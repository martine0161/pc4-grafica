# Session Handoff — Museo Virtual UNI (PC4)

## Contexto del proyecto
- **Workspace:** `C:\martin\universidad\grafica\pc4`
- **Stack:** Vite + Three.js (vanilla JS), Playwright instalado en `devDependencies` para validación visual.
- **Entrega:** Repositorio GitHub/GitLab + video demo de 10 minutos (5 min experiencia + 5 min código) hasta hoy a medianoche.

## Lo ya implementado
- **Campus Exterior UNI ([src/scene/campusWorld.js](file:///C:/martin/universidad/grafica/pc4/src/scene/campusWorld.js)):** Av. Túpac Amaru, Estación UNI del Metropolitano + 2 buses animados, Puente Metropolitano, Puertas 3/4A/4, INFOUNI, Gran Teatro UNI, CEPS-UNI, Pabellón Central Art Déco guinda y crema (1945), Mural de Ernest Malinowski, autos estacionados, 5 peatones animados, Parque Petróleo, FIQT, FIM y Cerro de la UNI.
- **Interior del Museo ([src/scene/museumInterior.js](file:///C:/martin/universidad/grafica/pc4/src/scene/museumInterior.js)):** 3 salas conectadas (Pinacoteca UNI con pinturas generadas en `public/textures/`, Sala de Arqueología con vitrinas temáticas, Sala Histórica Ing. Eduardo de Habich con alfombra azul marino, mesa histórica, instrumentos, estante giratorio, foto histórica y minerales).
- **Controles y UX:** Movimiento híbrido (`WASD` + `PointerLock` / arrastre de mouse), Tour Guiado de 8 paradas con `CatmullRomCurve3` + Web Speech API, Modo Inspección 360°, Minimapa 2D, Pasaporte UNI (`0/22`) y Trivia UNI (5 preguntas).
- **Fix reciente:** Movido `pin-codesido` de `z = 0.6` a `z = 11.4` en `src/exhibits/exhibitData.js` para no tapar la puerta de vidrio.

## MCPs recién instalados (listos en el nuevo chat)
Configurados en `C:\Users\marti\.gemini\config\mcp_config.json`:
1. **`3d-asset-server`** (`ASSET_DOWNLOAD_DIR` -> `C:\martin\universidad\grafica\pc4\public\assets`): para descargar texturas PBR reales (1K), HDRIs y modelos `.glb` CC0 (Poly Haven, AmbientCG, Kenney).
2. **`sketchfab-mcp`** (`uvx --with mcp<2 sketchfab-mcp` con `SKETCHFAB_API_TOKEN` configurado): para buscar y descargar modelos `.glb` reales (árboles, buses, autos, bancas, esculturas/cerámicas, instrumentos).

## Próximos pasos inmediatos en el nuevo chat
1. Usar `3d-asset-server` para descargar **3 HDRIs reales** (Día, Atardecer, Noche) + **texturas PBR reales** (asfalto, adoquines, estuco, césped, roca, madera) a `public/assets/` y reemplazar los fondos planos de `src/graphics/environment.js` (combinando HDRI `scene.background` + `THREE.Sky` / estrellas).
2. Usar `sketchfab-mcp` / `3d-asset-server` para descargar **modelos `.glb` livianos** (árboles, bancas, faroles, autos/buses, piezas de museo) y cargarlos con `GLTFLoader`.
3. Validar visualmente con Playwright (`npm run build` + capturas) antes de desplegar en Vercel/GitHub Pages y grabar el video demo.
