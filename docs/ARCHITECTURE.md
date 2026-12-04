# Arquitectura — Museo Virtual UNI

```text
src/
├── main.js                   # Orquestador, renderer WebGL con sombras suaves y loop principal
├── style.css                 # HUD, visor 360°, minimapa, banner de tour y trivia
├── graphics/
│   ├── textures.js           # Texturas procedurales (cemento pulido, alfombra azul, mural Malinowski, frisos, cuadros)
│   └── environment.js        # Ciclo Día/Atardecer/Noche + HDRI CC0 de Poly Haven (RGBELoader)
├── scene/
│   ├── campusWorld.js        # Av. Túpac Amaru, Metropolitano, Puertas 3/4A/4, CEPS, Teatro, Pabellón Central, Parque Petróleo, FIQT/FIM, Cerro UNI
│   ├── museumInterior.js     # 3 salas conectadas (Pinacoteca, Arqueología, Sala Habich) a cota y = 0.9m
│   └── zones.js              # 7 puntos de teletransporte (1-7)
├── exhibits/
│   ├── exhibitData.js        # 18 hitos y piezas reales del campus y museo
│   └── exhibitFactory.js     # Generación 3D procedural (LatheGeometry, Cuchimilco, mesa histórica, estante, preview 360°)
├── controls/
│   ├── playerControls.js     # PointerLock, colisiones AABB (Box2) e interpolación de altura en escalinata
│   ├── raycaster.js          # Detección de hover desde la mira central
│   ├── guidedTour.js         # Tour de 8 paradas con CatmullRomCurve3 + Web Speech API
│   └── inspectMode.js        # Segundo WebGLRenderer + OrbitControls para inspección 360°
├── audio/
│   └── soundEffects.js       # Efectos de sonido sintetizados con Web Audio API
└── ui/
    ├── hud.js                # Estado del HUD, pasaporte 0/18 y modal de inspección
    ├── minimap.js            # Minimapa top-down 2D fiel al plano satelital UNI
    └── trivia.js             # Trivia Cultural UNI (5 preguntas)
```
