# Strata™ · Portfolio 3D

Un recorrido en cinco escenas desarrollado con Next.js, React Three Fiber y Three.js. La marca es provisional y las tres obras son conceptos ficticios. No requiere una cuenta, servidor de datos ni claves de API.

## Ejecución local

Usá Node 24 y npm 11. El entorno probado usa Node 24.22.3 y npm 11.19.1. Desde la carpeta donde está este archivo ejecutá lo siguiente.

```sh
npm ci
npm run dev
```

Abrí http://localhost:3000 en un navegador con WebGL2. Para probar la versión optimizada, detené el servidor de desarrollo antes de ejecutar los siguientes comandos.

```sh
npm run build
npm start
```

La instalación inicial obtiene los paquetes de npm. Las fuentes se distribuyen localmente con Fontsource. Las escenas y los sonidos funcionan sin servicios externos.

## Tercera iteración

La entrada, el busto, la galería, la fábrica y el portal comparten una cámara. El modo oscuro conserva la imagen de plata sobre carbón y el naranja de la interfaz. El nuevo modo claro trabaja el entorno en marfil, plata y grafito. La cabecera ofrece idioma, tema y sonido. El botón con el sol abre el modo claro y la luna devuelve el modo oscuro.

Una visita nueva abre en inglés y en modo oscuro. El idioma y el tema quedan guardados en el navegador cuando hay almacenamiento disponible. El sonido requiere activación explícita en cada visita.

## Traducciones

Todos los textos editables del sitio están en `src/config/site.ts`, incluidos títulos, proyectos, mensajes de contacto, controles y nombres accesibles. Para agregar un idioma duplicá el bloque `es`, conservá el tipo `typeof en`, traducí las cadenas y registrá el nuevo código en `catalog`. El selector se actualiza a partir de sus claves. Consultá `docs/CONTENT_AND_CONFIG.md` para el ejemplo y las pruebas de correspondencia.

## Recorrido

- Usá la rueda, el gesto vertical, las flechas arriba y abajo, Page Up, Page Down, Inicio y Fin. Los saltos de teclado tienen una duración nominal de 480 ms y admiten pulsaciones consecutivas. Los números del lateral y Menu permiten ir a cualquier escena.
- En The Human Element, pasá el puntero por el mármol para descubrir la malla y las partículas. Acercá el puntero y mantené presionado el rostro o Hold to disperse. Con el foco en el botón también funcionan Espacio y Enter. Soltá para reconstruirlo.
- En Selected Works elegí un panel o su título. La malla se despliega en una ficha a pantalla completa. Usá las flechas del detalle, las teclas izquierda y derecha o un deslizamiento horizontal para cambiar de proyecto. Gallery o Escape restauran el punto y el foco de origen.
- En The Machine recorré la cinta entre dos filas de 16 brazos articulados hasta el reactor original. En escritorio, pasar por las áreas modifica la fase de los brazos y del núcleo.
- En The Exit, Start a project permite redactar y copiar un texto. El borrador se conserva mientras la sección permanece montada. No se envían formularios. Al configurar el correo aparece la opción de abrir el cliente de correo.
- Sound off inicia la música de sintetizadores y el ambiente espacial. En móvil se usa el botón con barras. Aparece un control de volumen. El audio se atenúa si la pestaña pierde visibilidad.
- Menu contiene Auto, Low, Medium y High, además del control independiente Reduce motion. La preferencia de movimiento del sistema se respeta al abrir la página.

## Personalización

| Archivo | Cambios |
| --- | --- |
| src/config/site.ts | Nombre, textos, proyectos, capacidades y contacto |
| src/config/quality.ts | Límites de DPR, densidades de polvo y dispersión, resolución del reflejo, curva, exposición y grano |
| src/app/globals.css | Variables CSS de interfaz, tipografía, tamaños y composición responsive |
| src/experience/transition.ts | Puntos principales, recorrido de cámara y tramos de transición |
| src/experience/Renderer.ts | Luces de referencia, fondos, cámara, calidad, doble render y selección 3D |
| src/audio/ambience.ts | Frecuencias, mezcla y ambiente de cada sección |
| src/audio/score.ts y music.ts | Armonía, melodía, tempo, pulso y eco |
| src/geometry/assembly.ts | Estaciones robóticas, articulaciones y cinta |
| src/shaders | Superficies, retrato, obras y procesado final |

### Obras y contacto

Para sustituir los ejemplos, editá `projects` y sus traducciones en `src/config/site.ts`. Cada entrada incluye nombre, categoría, descripción, tecnologías y año. Cambiá el campo `concept` de cada idioma en `src/config/site.ts` solo cuando se trate de trabajos verificados. Cada uno de los tres paneles tiene su propio algoritmo en `src/shaders/projects.ts`.

La puesta en escena está compuesta para tres obras. Para añadir un cuarto panel, extendé el shader con su índice, distribuí los centros en Gallery.ts y actualizá el generador de vistas alternativas y sus reglas CSS. Actualizá también la grilla de los botones en globals.css y la prueba táctil. La alternativa para un catálogo extenso es paginar por grupos de tres.

Reemplazá los campos de contacto REPLACE_WITH_ por un correo y enlaces HTTPS. Los campos incompletos no generan enlaces. El texto y la marca son configurables. El símbolo se dibuja en Interface.tsx y en el favicon de app.

## Arquitectura

- La página del App Router monta la interfaz HTML y difiere la carga del módulo 3D hasta el cliente. La navegación mantiene un único Canvas de Fiber. La comprobación inicial de WebGL2 usa un contexto temporal que se libera antes de mostrar el recorrido.
- Lenis recibe el reloj de GSAP. ScrollTrigger mide el documento y entrega el progreso. Zustand comparte estados discretos. Las posiciones de alta frecuencia circulan por referencias sin provocar renderizados React por cada frame.
- Renderer actualiza una cámara principal y reutiliza los dos destinos de renderizado de Drei. Fuera del cruce solo se dibuja una escena. Durante el cruce se dibujan los dos espacios vecinos. Un shader transforma las coordenadas de pantalla para curvar ambos planos, refractar el borde y procesar la luminancia. El mismo cálculo admite ambos sentidos del scroll. En movimiento reducido se salta al encuadre estable.
- Las escenas se construyen bajo demanda. La siguiente geometría se prepara por adelantado en calidades media y alta. Las visitadas permanecen en caché, sin animarse ni dibujarse fuera de plano. El cierre libera buffers, shaders, texturas y listeners. Se comparte una textura de ruido sembrado y se reutilizan materiales y primitivas dentro de cada Kit.
- La geometría facial procede de perfiles interpolados, relieves anatómicos y superficies adicionales para ojos, orejas, pelo y cuello. La nube muestrea las posiciones originales y se desplaza en GPU. El retorno no depende de integrar una simulación física.
- Las reflexiones se obtienen al invertir la cámara respecto del piso, ocultar el piso y dibujar a menor resolución. Los materiales emplean iluminación calculada en GLSL. Las sombras de contacto y la niebla son aproximaciones artísticas.
- Se eligió un compositor GLSL propio para mantener juntos los dos puntos de vista del recorrido. Los paquetes de postprocessing quedan disponibles para experimentar con otras pasadas, fuera del bucle actual. Para presionar y desplazar se usan Pointer Events nativos. Leva se carga solo en desarrollo.

## Pruebas y diagnóstico

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`npm run verify` encadena los primeros cuatro controles. Playwright sirve la compilación de producción en el puerto 3193, que debe estar libre. APP_URL permite elegir expresamente otra instancia en ejecución. Usa Chromium del sistema en Linux al encontrarlo. Para otro ejecutable definí CHROMIUM_PATH o instalá el navegador de prueba con `npx playwright install chromium`. SwiftShader se usa únicamente en el proceso de pruebas. La prueba de memoria compara recuentos al completar diez vueltas. Para revisar la accesibilidad automatizada se usa axe-core.

- `/?debug` en desarrollo abre Leva y estadísticas de rendimiento.
- `/?static` activa la interfaz alternativa sin 3D. Las imágenes WebP de public/stills se generan con el propio renderizador. No intervienen en el recorrido WebGL.
- `/?still` oculta la interfaz y congela el tiempo para capturas. `npm run posters` regenera las cinco vistas de escena y las tres obras, cada una en dos orientaciones y dos temas, con el servidor activo en 3000 o en APP_URL.
- `/?measure` expone en el Canvas los atributos data-resources, data-pose, data-offset, data-take, data-blend, data-focus, data-expanded, data-proximity y data-dispersion para las pruebas.
- `npm run format` aplica Prettier al código y los tests.

## Guía para continuar

Consultá `docs/CODEX_FIRST_TASK.md` para retomar el trabajo, `docs/TECHNICAL_ARCHITECTURE.md` para entender las poses y los recursos, y `docs/QUALITY_CHECKLIST.md` para repetir la batería de pruebas. Los resultados y sus limitaciones están en `docs/VALIDATION.md`.

## Alcance de la versión

La escultura es estilizada y se compone de superficies independientes. La máquina es una coreografía cinemática. La abertura, las reflexiones y los paneles son generados por código. En equipos sin WebGL2 se puede navegar, consultar las obras y redactar el contacto con vistas fijas. Para revisar el movimiento, la calidad de los reflejos y el consumo en equipos reales, consultá docs/VALIDATION.md.

La descarga de código que aparece en la vista privada de entrega se habilita solo en esa compilación. La instalación normal no expone el código fuente en la web. No subas un ZIP a public al desplegar.
