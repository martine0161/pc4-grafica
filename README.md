# Museo Virtual UNI — Campus Puerta 3, Pabellón Central y Museo Eduardo J. de Habich

Experiencia web 3D interactiva desarrollada con **Vite** y **Three.js** para **Computación Gráfica (PC4)**, modelada fielmente a partir de la geografía, colores y salas reales de la **Universidad Nacional de Ingeniería (UNI)** en Lima, Perú.

## Mundo y Salas Reales

1. **Campus Exterior UNI (Av. Túpac Amaru → Cerro de la UNI):**
   - **Av. Túpac Amaru / Metropolitano BRT:** bus articulado animado y **Puente Metropolitano a la UNI**.
   - **Puerta N° 3, Puerta 4A y Puerta N° 4:** muro perimetral terracota, garita y señalización real; **INFOUNI**, **Gran Teatro UNI** y **CEPS-UNI** (edificio ocre con torre de vidrio).
   - **Pabellón Central Art Déco (1945):** fachada **guinda (`#741e1c`) y crema (`#dfd7c2`)**, 4 pilastras, escalinata gris con peldaños curvos, astas de bandera, escalera metálica lateral, estación de reciclaje y **Mural de Ernest Malinowski**.
   - **Sector Este:** **Parque Petróleo**, facultades **FIQT** y **FIM / Lab 04**, y el **Cerro de la UNI** en el horizonte.
2. **Interior del Museo (3 Salas Interconectadas):**
   - **Pinacoteca UNI:** piso de cemento pulido gris, muros blancos, rieles de iluminación, 5 obras peruanas y vitrina central.
   - **Sala de Arqueología Prehispánica:** grandes ventanales cuadriculados, frisos prehispánicos y vitrinas temáticas reales (**Fertilidad** con Cuchimilco Chancay, **Flora** con cántaro Chancay y botella Chimú, y **Aves y Mamíferos**).
   - **Sala Histórica Ing. Eduardo J. de Habich:** alfombra azul marino, **gran mesa de sesiones con sillas talladas**, balanza analítica de latón, goniómetro, máquina de escribir, foto histórica grupal y **estante giratorio de madera con libros antiguos**.

## Funcionalidades Interactivas

- **Ciclo Día / Atardecer / Noche** con **Poly Haven HDRI (CC0 sin API key)** y encendido automático de faroles y reflectores.
- **Tour Guiado Cinemático (8 paradas)** con `CatmullRomCurve3` y audioguía en español (`window.speechSynthesis`).
- **Modo Inspección 360°** (`OrbitControls` en visor dedicado) para las **18 piezas e hitos**.
- **Gamificación:** **Pasaporte UNI (`0/18`)**, **Minimapa 2D en vivo** fiel al plano satelital, **Trivia UNI (5 preguntas)** y efectos de sonido con **Web Audio API**.

## Controles

| Acción | Entrada |
| :--- | :--- |
| Caminar y subir escalinata | `W` `A` `S` `D` o Flechas |
| Mirar alrededor | Mouse (con cursor bloqueado) |
| Inspeccionar pieza / hito en 360° | `Clic izquierdo` apuntando al objetivo |
| Teletransporte a zonas | Teclas `1`–`7` o barra inferior |
| Día / Atardecer / Noche | Selector superior en el HUD |

## Instalación local y build

```bash
npm install
npm run dev
npm run build
```

Documentación adicional: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/PRESENTATION_GUIDE.md](docs/PRESENTATION_GUIDE.md)
