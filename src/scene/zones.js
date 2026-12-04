import { FLOOR_Y } from './museumInterior.js';

/**
 * Teleportation presets covering the full UNI Campus + 3 Museum Galleries.
 */
export const MUSEUM_ZONES = {
  honorio: {
    id: 'honorio',
    label: 'Est. Honorio Delgado',
    position: [-37.6, 2.0, -82.0],
    lookAt: [-33.6, 2.0, -80.0],
  },
  metropolitano: {
    id: 'metropolitano',
    label: 'Estación UNI',
    position: [-38.0, 2.0, -15.5],
    lookAt: [-38.0, 2.5, -27.5],
  },
  puerta4: {
    id: 'puerta4',
    label: 'Puerta 4',
    position: [-23.5, 1.65, -27.5],
    lookAt: [-19.5, 2.5, 0.0],
  },
  estadio: {
    id: 'estadio',
    label: 'Estadio UNI / P5',
    position: [-10.0, 1.65, -76.0],
    lookAt: [12.0, 2.0, -76.0],
  },
  puerta3: {
    id: 'puerta3',
    label: 'Puerta 3',
    position: [-23.5, 1.65, 32.5],
    lookAt: [-12, 2.5, 10],
  },
  ceps: {
    id: 'ceps',
    label: 'CEPS / Teatro',
    position: [-23.5, 1.65, -27.5],
    lookAt: [-16, 4.5, -36],
  },
  pabellon: {
    id: 'pabellon',
    label: 'Pabellón Central',
    position: [-21.0, 1.65, 0],
    lookAt: [-10.2, 4.0, 0],
  },
  pinacoteca: {
    id: 'pinacoteca',
    label: 'Pinacoteca',
    position: [-4.5, FLOOR_Y + 1.65, 2.5],
    lookAt: [-9.5, FLOOR_Y + 2.0, 6.5],
  },
  arqueologia: {
    id: 'arqueologia',
    label: 'Arqueología',
    position: [3.2, FLOOR_Y + 1.65, -4.0],
    lookAt: [3.2, FLOOR_Y + 1.4, -8.2],
  },
  habich: {
    id: 'habich',
    label: 'Sala Habich',
    position: [5.5, FLOOR_Y + 1.65, 5.5],
    lookAt: [11.5, FLOOR_Y + 1.4, 5.5],
  },
  petroleo: {
    id: 'petroleo',
    label: 'Parque Petróleo',
    position: [26.0, 1.65, -10.0],
    lookAt: [55.0, 5.0, -10.0],
  },
  biblioteca: {
    id: 'biblioteca',
    label: 'Biblioteca / Campus',
    position: [-5.0, 1.65, -35.0],
    lookAt: [18.0, 4.5, -35.0],
  },
};
