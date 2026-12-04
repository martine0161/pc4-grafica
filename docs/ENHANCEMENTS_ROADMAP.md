# Hoja de Ruta de Mejoras — Museo Virtual UNI

Lista priorizada de mejoras investigadas y aplicadas sobre el proyecto (interior del museo, tour guiado/UX y campus exterior UNI).

## 1. Interior del Museo
- [x] **Iluminación jerárquica y PBR:** Mapas HDRI de Poly Haven (`RGBELoader`) combinados con `SpotLight` dedicados en vitrinas y rieles de iluminación físicos en la Pinacoteca.
- [x] **Vitrinas realistas con marcos:** Vitrinas con `MeshPhysicalMaterial` translúcido, aristas metálicas, pedestales acrílicos internos y rótulos temáticos (*Fertilidad*, *Flora*, *Aves y Mamíferos*).
- [x] **Modo Inspección 360°:** Visor aislado con `OrbitControls`, rotación 360°, zoom y control de luz de estudio.
- [x] **Variedad de obras y mobiliario:** 7 pinturas reales (incluyendo Sabogal, Trabajador, Procesión, Szyszlo, Codesido, Baca Flor), bancas de galería, paneles informativos murales en Arqueología, línea de tiempo UNI (1876–2026) y vitrina de Minerales del Perú en Sala Habich.
- [ ] **Audio espacial posicional (`PositionalAudio`):** Murmullo de sala tenue y audioguías direccionales por proximidad.

## 2. Tour Guiado y UX
- [x] **Transiciones de cámara fluidas:** Curvas `CatmullRomCurve3` con easing cúbico independientes del FPS (`performance.now()`) y controles de Pausar, Silenciar, Siguiente y Salir.
- [x] **Controles híbridos sin bloqueo:** Movimiento `WASD`/Flechas activo tanto con `PointerLock` como con arrastre de mouse (fallback), además de colisiones AABB y escalinata caminable.
- [x] **Minimapa 2D en vivo + Pasaporte + Trivia:** Proyección cenital fiel al plano satelital UNI, progreso `0/22` y Trivia UNI con efectos Web Audio API.
- [ ] **Joystick táctil móvil:** Soporte de joystick virtual para pantallas táctiles.

## 3. Exterior del Campus UNI
- [x] **Texturas PBR exteriores:** Concreto/losetas en veredas, asfalto con carriles en Av. Túpac Amaru, estuco guinda/crema en Pabellón Central, césped en Parque Petróleo y roca estratificada en el Cerro UNI.
- [x] **Estación UNI del Metropolitano + Buses:** Estación techada bajo el puente peatonal y 2 buses articulados animados en sentidos opuestos.
- [x] **Peatones / Estudiantes animados:** Visitantes caminando por la alameda, Puerta 3, Puerta 4A y Parque Petróleo con ciclo de caminata procedural.
- [x] **Autos estacionados y facultades:** Vehículos estacionados en la explanada, ventanas en FIQT y FIM, pérgola y torre petrolera en Parque Petróleo.
- [ ] **InstancedMesh + LODs masivos:** Optimización con `InstancedMesh` para escalar a cientos de árboles y peatones.
