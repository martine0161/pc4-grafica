import * as THREE from 'three';

/**
 * Single Source of Truth for UNI Campus gates, Metropolitano stations,
 * pedestrian bridge geometry, and active HUD zone detection.
 */
export const CAMPUS_GATES = [
  { id: 'puerta5', zStart: -82, zEnd: -75, title: 'PUERTA N° 5 — UNI', sub: 'Estadio UNI · Admisión · Honorio Delgado' },
  { id: 'puerta4', zStart: -31, zEnd: -24, title: 'PUERTA N° 4 — UNI', sub: 'Puente Metropolitano · CEPS y Teatro' },
  { id: 'puerta4a', zStart: -2, zEnd: 6, title: 'PUERTA 4A — UNI', sub: 'Acceso Pabellón Central y Museo' },
  { id: 'puerta3', zStart: 29, zEnd: 36, title: 'PUERTA N° 3 — UNI', sub: 'Av. Túpac Amaru · Ingreso Principal' },
];

export const METRO_STATIONS = {
  honorio: { xMin: -40.5, xMax: -35.5, zMin: -93.0, zMax: -71.0, platformY: 0.35 },
  uni: { xMin: -40.5, xMax: -35.5, zMin: -33.0, zMax: -11.0, platformY: 0.35 },
};

export const PERIMETER_WALL_X = -26.0;

export const PEDESTRIAN_BRIDGE = {
  deckY: 4.6,
  spanXMin: -40.5,
  spanXMax: -28.4,
  spanZMin: -29.2,
  spanZMax: -25.8,
  stationRampZStart: -19.0,
  stationRampZEnd: -26.0,
  // Sidewalk ramp runs parallel to the perimeter wall (x: -30.2..-28.4, z: -25.8..-17.8)
  // leaving a spacious 2.4m flat sidewalk (x: -28.4..-26.0) straight into Puerta 4.
  sidewalkRampXMin: -30.2,
  sidewalkRampXMax: -28.4,
  sidewalkRampZStart: -25.8,
  sidewalkRampZEnd: -17.8,
};

/**
 * Computes the exact walkable ground elevation at (x, z) from the shared blueprint.
 */
export function getBlueprintGroundHeight(x, z, museumFloorY) {
  if (x >= -10.2 && x <= 17.8 && z >= -13.8 && z <= 13.8) return museumFloorY;
  if (x >= -13.6 && x < -10.2 && Math.abs(z) <= 4.2) return museumFloorY;
  if (x >= -16.0 && x < -13.6 && Math.abs(z) <= 3.2) {
    const t = (x - -16.0) / (-13.6 - -16.0);
    return THREE.MathUtils.clamp(t, 0, 1) * museumFloorY;
  }

  const hSt = METRO_STATIONS.honorio;
  if (x >= hSt.xMin && x <= hSt.xMax && z >= hSt.zMin && z <= hSt.zMax) {
    return hSt.platformY;
  }

  const uSt = METRO_STATIONS.uni;
  const br = PEDESTRIAN_BRIDGE;

  // Flat bridge deck + west landing over Estación UNI (checked BEFORE station platform to avoid drops)
  if (z >= br.spanZMin && z <= br.spanZMax && x >= br.spanXMin && x <= br.spanXMax) {
    return br.deckY;
  }

  // Estación UNI platform & gentle 7m north ramp (z: -19.0 -> -26.0, full platform width)
  if (x >= uSt.xMin && x <= uSt.xMax && z >= uSt.zMin && z <= uSt.zMax) {
    if (z <= br.stationRampZStart && z >= br.stationRampZEnd) {
      const t = THREE.MathUtils.clamp(
        (br.stationRampZStart - z) / (br.stationRampZStart - br.stationRampZEnd),
        0,
        1
      );
      return uSt.platformY + t * (br.deckY - uSt.platformY);
    }
    if (z < br.stationRampZEnd) {
      return br.deckY;
    }
    return uSt.platformY;
  }

  // Sidewalk ramp descending south along the wall to y = 0 near Puerta 4
  if (
    x >= br.sidewalkRampXMin &&
    x <= br.sidewalkRampXMax &&
    z > br.sidewalkRampZStart &&
    z <= br.sidewalkRampZEnd
  ) {
    const t = THREE.MathUtils.clamp(
      (br.sidewalkRampZEnd - z) / (br.sidewalkRampZEnd - br.sidewalkRampZStart),
      0,
      1
    );
    return t * br.deckY;
  }

  return 0;
}

/**
 * Returns the active zone ID for HUD highlighting based on player (x, z).
 */
export function getZoneAtPosition(x, z) {
  if (x <= -34.5 && z <= -65) return 'honorio';
  if (x <= -34.5 && z >= -36 && z <= -8) return 'metropolitano';
  if (x >= -10 && x <= 18 && z >= -13.5 && z <= 13.5) {
    if (x >= 2 && z >= -2) return 'habich';
    if (x >= -1 && z < -2) return 'arqueologia';
    return 'pinacoteca';
  }
  if (z <= -60) return 'estadio';
  if (x <= -14 && z >= -34 && z <= -18) return 'puerta4';
  if (x >= 20 && x <= 45 && z >= -27 && z <= 7) return 'petroleo';
  if (x >= -24 && x <= -10 && z >= -12 && z <= 12) return 'pabellon';
  return null;
}
