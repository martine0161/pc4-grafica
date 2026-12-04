import * as THREE from 'three';
import { EXHIBITS } from '../exhibits/exhibitData.js';

/**
 * Renders a live top-down 2D Canvas minimap matching the real UNI satellite map:
 * Av. Túpac Amaru (West), CEPS, Teatro, Pabellón Central/Museo, Parque Petróleo, FIQT/FIM, Cerro UNI.
 */
export function createMinimap(canvasEl) {
  const ctx = canvasEl.getContext('2d');
  const w = canvasEl.width;
  const h = canvasEl.height;

  // World bounds mapped: x in [-46, 84], z in [-96, 54]
  const mapX = (wx) => ((wx + 46) / 130) * w;
  const mapY = (wz) => ((wz + 96) / 150) * h;

  const dir = new THREE.Vector3();

  function render(camera, discoveredIds) {
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(14, 17, 24, 0.94)';
    ctx.fillRect(0, 0, w, h);

    // Av. Túpac Amaru (West)
    ctx.fillStyle = 'rgba(80, 86, 98, 0.45)';
    ctx.fillRect(mapX(-46), 0, mapX(-28) - mapX(-46), h);

    // Cerro de la UNI (East)
    ctx.fillStyle = 'rgba(107, 93, 77, 0.45)';
    ctx.fillRect(mapX(68), 0, mapX(84) - mapX(68), h);

    // Parque Petróleo
    ctx.fillStyle = 'rgba(56, 102, 59, 0.45)';
    ctx.fillRect(mapX(20), mapY(-27), mapX(44) - mapX(20), mapY(7) - mapY(-27));

    // Estaciones Metropolitano (Honorio Delgado & UNI) + Puente Peatonal
    ctx.fillStyle = 'rgba(30, 58, 138, 0.75)';
    ctx.fillRect(mapX(-40.5), mapY(-93), mapX(-35.5) - mapX(-40.5), mapY(-71) - mapY(-93));
    ctx.fillRect(mapX(-40.5), mapY(-33), mapX(-35.5) - mapX(-40.5), mapY(-11) - mapY(-33));
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillRect(mapX(-38), mapY(-29), mapX(-26) - mapX(-38), mapY(-26) - mapY(-29));

    // Estadio UNI (Puerta 5)
    ctx.fillStyle = 'rgba(21, 128, 61, 0.55)';
    ctx.fillRect(mapX(-4), mapY(-87), mapX(28) - mapX(-4), mapY(-65) - mapY(-87));

    // Campus buildings (Admisión, FIGMM, CEPS, Teatro, FIQT, FIM, BCUNI, FIA, Comedor, FAUA, Polideportivo)
    ctx.fillStyle = 'rgba(184, 162, 109, 0.38)';
    ctx.fillRect(mapX(-22), mapY(-71), mapX(-10) - mapX(-22), mapY(-57) - mapY(-71)); // Admisión
    ctx.fillRect(mapX(27), mapY(-66), mapX(45) - mapX(27), mapY(-50) - mapY(-66)); // FIGMM
    ctx.fillRect(mapX(-24), mapY(-48), mapX(-12) - mapX(-24), mapY(-32) - mapY(-48)); // CEPS
    ctx.fillRect(mapX(-23), mapY(-24), mapX(-11) - mapX(-23), mapY(-11) - mapY(-24)); // Teatro
    ctx.fillRect(mapX(48), mapY(-23), mapX(66) - mapX(48), mapY(-1) - mapY(-23)); // FIQT
    ctx.fillRect(mapX(48), mapY(11), mapX(66) - mapX(48), mapY(33) - mapY(11)); // FIM
    ctx.fillRect(mapX(10), mapY(-42), mapX(26) - mapX(10), mapY(-28) - mapY(-42)); // BCUNI
    ctx.fillRect(mapX(11), mapY(-25), mapX(25) - mapX(11), mapY(-13) - mapY(-25)); // FIA
    ctx.fillRect(mapX(8.5), mapY(28), mapX(23.5) - mapX(8.5), mapY(40) - mapY(28)); // Comedor
    ctx.fillRect(mapX(34), mapY(33.5), mapX(50) - mapX(34), mapY(46.5) - mapY(33.5)); // FAUA
    ctx.fillStyle = 'rgba(29, 111, 66, 0.55)';
    ctx.fillRect(mapX(35), mapY(-45), mapX(57) - mapX(35), mapY(-31) - mapY(-45)); // Polideportivo

    // Pabellón Central & Museo
    ctx.fillStyle = 'rgba(116, 30, 28, 0.55)';
    ctx.strokeStyle = 'rgba(201, 162, 77, 0.85)';
    ctx.lineWidth = 1.4;
    const mx = mapX(-10);
    const my = mapY(-14);
    const mw = mapX(18) - mx;
    const mh = mapY(14) - my;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeRect(mx, my, mw, mh);

    // Labels
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = '8px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MUSEO', mapX(4), mapY(1));
    ctx.fillText('P3', mapX(-26), mapY(33));
    ctx.fillText('CEPS', mapX(-18), mapY(-39));
    ctx.fillText('CERRO', mapX(75), mapY(0));

    // Exhibits & landmarks
    for (const ex of EXHIBITS) {
      const exX = mapX(ex.position[0]);
      const exY = mapY(ex.position[2]);
      const found = discoveredIds.has(ex.id);
      ctx.beginPath();
      ctx.arc(exX, exY, found ? 3.1 : 2.4, 0, Math.PI * 2);
      ctx.fillStyle = found ? '#4ade80' : '#c9a24d';
      ctx.fill();
    }

    // Player position & viewing cone
    const px = mapX(camera.position.x);
    const py = mapY(camera.position.z);
    camera.getWorldDirection(dir);
    const angle = Math.atan2(dir.z, dir.x);

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 13, angle - 0.45, angle + 0.45);
    ctx.closePath();
    ctx.fillStyle = 'rgba(96, 165, 250, 0.36)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#60a5fa';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  return { render };
}
