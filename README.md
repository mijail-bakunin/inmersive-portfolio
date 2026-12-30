# Strata™ · Portfolio 3D

Un recorrido en siete escenas desarrollado con Next.js, React y Three.js. La marca es provisional y las tres obras son conceptos ficticios. No requiere una cuenta, servidor de datos ni claves de API.

## El Laberinto

El laberinto funciona como pasaje de cámara entre la ciudad y The Entrance. El scroll permite recorrerlo en ambos sentidos. La geometría compartida se construye en `src/scenes/LabApproach.ts` y el recorrido en `src/experience/labPath.ts`. Las vistas fijas se regeneran con `LAB_ONLY=1 npm run posters` y `APP_URL` apuntando a la compilación local.

En el laberinto, ↑/W y ↓/S avanzan y retroceden. ←/A y →/D dan pasos laterales. Arrastrá con el botón izquierdo del mouse para mirar en cualquier dirección. Con el teclado, Q/E giran la vista y R/F la suben o bajan. En táctil, mantené y desplazá un dedo en la mitad izquierda para caminar y arrastrá otro en la derecha para mirar. Los dos gestos pueden combinarse.

La sala del altar reúne columnas estriadas, dos relieves de toro y un aro atravesado por luz. La lluvia forma ondas sobre el suelo y el agua. Al acercarte de frente al monolito, la mano se apoya sobre el borde de bronce. Soltá el avance para mirar el reflejo. Seguí avanzando para sumergirte y emerger en The Entrance o retrocedé para volver a la sala. El icono de cámara ofrece video en vivo con permiso explícito. El video se procesa en el dispositivo, se usa un retrato generado cuando no se detecta un rostro y la cámara se detiene al salir del laberinto.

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

La instalación inicial obtiene los paquetes de npm. Las fuentes de interfaz se distribuyen localmente con Fontsource; Instrument Serif y Manrope se cargan de forma asíncrona desde Google Fonts para las páginas editoriales, con fallback serif y sans local. Las escenas y los sonidos funcionan sin servicios externos.

## Intro cinematográfica · Geometría imposible

La apertura reproduce un recorrido 3D de 20 segundos. La cámara recorre el horizonte, atraviesa una proyección de tránsito, desciende entre las torres y frena frente al laberinto. Al terminar, continúa hacia el laberinto.

- Las flechas izquierda y derecha retroceden y adelantan la intro. Mantenelas pulsadas para recorrerla.
- También podés arrastrar horizontalmente. La rueda con Shift o las teclas + y − ajustan el acercamiento.
- Page Up/Down permiten cambiar de escena.
- El audio sigue apagado hasta activarlo. Los efectos de llegada y chispas acompañan el recorrido cuando está habilitado.
- Con movimiento reducido se presenta un encuadre fijo y se conserva la navegación.

La cabecera incluye preferencias, audio y un menú de páginas. El contacto sigue disponible en The Exit y en la página Contact. Las páginas Home, About, Contact, Articles, Tools y Credits son rutas reales; las secundarias combinan renders locales con dos secciones de texto de muestra, todo editable en `src/config/site.ts`.

La cámara y los tiempos se ajustan en src/experience/transition.ts. La ciudad se construye en src/scenes/City.ts, CityCinema.ts y CityLandmarks.ts. Las capturas de los momentos principales están en docs/captures/v5.

## Tercera iteración

La entrada, el retrato, la galería, la fábrica y el portal comparten una cámara. The Human Element usa la imagen de referencia que aportaste, con profundidad 2.5D y descomposición localizada en partículas y glitch CRT al pasar el puntero. El modo oscuro conserva la imagen de plata sobre carbón y el naranja de la interfaz. El modo claro trabaja el entorno en marfil, plata y grafito. La cabecera ofrece idioma, tema y un icono de audio.

Una visita nueva abre en inglés y en modo oscuro. El idioma y el tema quedan guardados en el navegador cuando hay almacenamiento disponible. El sonido opcional se inicia con el icono de barras y requiere una acción explícita en cada visita.

## Traducciones

Todos los textos editables del sitio están en `src/config/site.ts`, incluidos títulos, proyectos, mensajes de contacto, controles y nombres accesibles. Para agregar un idioma duplicá el bloque `es`, conservá el tipo `typeof en`, traducí las cadenas y registrá el nuevo código en `catalog`. El selector se actualiza a partir de sus claves. Consultá `docs/CONTENT_AND_CONFIG.md` para el ejemplo y las pruebas de correspondencia.

## Recorrido

- La intro se reproduce automáticamente. Las flechas izquierda/derecha permiten retroceder y adelantarla. Para recorrer las escenas, usá la rueda, el gesto vertical, las flechas, Page Up/Down, Inicio y Fin. Los saltos de teclado duran 480 ms.
- En The Human Element, el puntero arrastra partículas en un campo fluido, con un parche pequeño de wireframe y glitches localizados. Un clic da un impulso breve. El rostro gira con el cursor. Mantené presionado el rostro, el botón «+» o la tecla +. Al desprenderse el mármol aparecen los músculos y tendones, luego el cráneo y finalmente el polvo. Al soltar, el rostro se recompone.
- En Selected Works elegí un panel. La ficha abre a pantalla completa. Usá sus flechas, las teclas izquierda/derecha o un deslizamiento para cambiar de proyecto; el icono «×» o Escape cierra y devuelve el foco.
- En The Machine recorré la cinta entre dos filas de 16 brazos articulados hasta el reactor original. En escritorio, pasar por las áreas modifica la fase de los brazos y del núcleo.
- En The Exit, el formulario valida nombre, email, tipo de proyecto y mensaje. Al configurar el correo en `src/config/site.ts`, prepara el mensaje en la aplicación de correo del visitante. El sitio no tiene un servicio de envío propio.
- El icono de barras activa o pausa la música. Al activarla aparece el selector de volumen; el audio se atenúa si la pestaña pierde visibilidad.
- El menú de la cabecera abre las páginas del sitio. La calidad se adapta automáticamente y el sistema respeta `prefers-reduced-motion`.

## Personalización

| Archivo | Cambios |
| --- | --- |
| src/config/site.ts | Nombre, textos, proyectos, páginas de muestra, redes y contacto |
| public/images/luminous-echoe-medium-shot.webp | Retrato de referencia suministrado por el usuario; textura de The Human Element |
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

Reemplazá los campos `REPLACE_WITH_` por un correo y enlaces HTTPS. Los seis iconos del footer aparecen atenuados hasta que cada URL esté configurada. Definí `NEXT_PUBLIC_SITE_URL` con el dominio publicado para habilitar canonical y direcciones absolutas de metadatos. La imagen Open Graph usa la vista local de la ciudad. El texto y la marca son configurables; el símbolo se dibuja en `SiteChrome.tsx` y en el favicon de app.

## Arquitectura

- La página del App Router monta la interfaz HTML y difiere la carga del módulo 3D hasta el cliente. La navegación mantiene un único Canvas persistente de Three.js. THREE.Timer mide el tiempo entre fotogramas y se sincroniza con la visibilidad de la pestaña. La comprobación inicial de WebGL2 usa un contexto temporal que se libera antes de mostrar el recorrido.
- Lenis recibe el reloj de GSAP. ScrollTrigger mide el documento y entrega el progreso. Zustand comparte estados discretos. Las posiciones de alta frecuencia circulan por referencias sin provocar renderizados React por cada frame.
- Renderer actualiza una cámara principal y reutiliza dos destinos WebGLRenderTarget de Three.js. Fuera del cruce solo se dibuja una escena. Durante el cruce se dibujan los dos espacios vecinos. Un shader transforma las coordenadas de pantalla para curvar ambos planos, refractar el borde y procesar la luminancia. El mismo cálculo admite ambos sentidos del scroll. En movimiento reducido se salta al encuadre estable.
- Las escenas se construyen bajo demanda. La siguiente geometría se prepara por adelantado en calidades media y alta. Las visitadas permanecen en caché, sin animarse ni dibujarse fuera de plano. El cierre libera buffers, shaders, texturas y listeners. Se comparte una textura de ruido sembrado y se reutilizan materiales y primitivas dentro de cada Kit.
- The Human Element renderiza el retrato local como textura en una malla subdividida con profundidad derivada de luminancia. La retícula y los glitches se aplican en GLSL; la nube de partículas se muestrea de la silueta de la propia imagen y se desplaza en GPU. El retorno no depende de integrar una simulación física.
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
