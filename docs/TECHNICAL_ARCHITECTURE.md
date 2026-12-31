# Arquitectura implementada

## Entrada y navegación

Next.js sirve la ruta raíz. `src/experience/Experience.tsx` separa los controles HTML de `World.tsx`, que mantiene un único Canvas con Three.js y un THREE.Timer vinculado a la pestaña. El recorrido tiene siete paradas entre la apertura Impossible Geometry, The Labyrinth y los cinco espacios principales. Los módulos de `src/scenes` reciben un Kit. Zustand comunica estados discretos mientras `motion` conserva los valores de alta frecuencia fuera de React.

Lenis recibe el reloj de GSAP. ScrollTrigger mide la longitud desplazable y `useJourney.ts` la convierte en una posición entre 0 y 6. Las paradas se numeran del 00 al 06. La 01 entra en el marco del laberinto en 0,91. El movimiento corto deja el plano donde lo soltó el visitante. En el intervalo donde se ven dos espacios, `landing` completa la transición según el último sentido del gesto. La barra lateral mantiene su propio progreso, recorre las transiciones intermedias y acepta cambios de destino. En el laberinto las flechas y WASD controlan un recorrido libre con colisiones en coordenadas de la escena. El scroll conserva la posición aproximada del visitante sin corregir su dirección ni obligarlo a seguir la ruta guiada.

El teclado usa un reloj de 480 ms con requestAnimationFrame. Cada pulsación parte de la posición actual y calcula la próxima parada desde el destino ya solicitado. Se omite la toma de llegada para esos saltos. Al cambiar el tamaño de la ventana se sincronizan las dimensiones de Lenis y ScrollTrigger y se conserva el progreso.

## Cámara y composición

- `src/experience/transition.ts` contiene `shots` y la función pura `compose`. Las seis coordenadas de cada pose son x, y, z, inclinación, giro horizontal y campo visual. Los ángulos de giro se expresan en radianes y el campo visual en grados. Cada toma declara la pose base y los desplazamientos de entrada, salida, llegada y móvil.
- `Renderer.ts` calcula una pose por espacio visible. El parámetro de llegada dura de 1,65 a 2,45 segundos de animación y se atenúa fuera del centro. No desplaza el documento. Con movimiento reducido se dibuja directamente la pose estable.
- Se reutilizan dos WebGLRenderTarget. Solo durante las transiciones se componen dos espacios. El laberinto mantiene la perspectiva rectilínea y comparte las coordenadas del arco con la ciudad. El suelo utiliza una cámara reflejada y un destino de menor resolución. `src/shaders/post.ts` curva las dos vistas, modula la unión y realiza la conversión a luminancia, grano, viñeta y trama de barrido. El tiempo se congela en las vistas fijas.
- `geometry/trace.ts` genera semillas una sola vez. Los shaders calculan las trayectorias y el barrido de malla sobre la esfera y el núcleo. El portal lineal se construye en `Exit.ts`.

## Geometría e interacción

`Human.ts` carga en paralelo el mármol de `site.portrait` y las tres ediciones de `site.faceLayers`. Las cuatro texturas comparten una única malla subdividida. `registerLayers` alinea cada textura con la escultura en las coordenadas de los vértices. Los puntos de polvo usan la misma transformación y toman el color del material saliente. `FaceTimeline` mide la pulsación en milisegundos y conserva al menos un fotograma de cada capa si el dispositivo tarda en dibujar. La luminancia añade un relieve 2.5D leve. El shader aplica una máscara local de disolución al pasar el puntero: un parche pequeño revela malla y cortes horizontales CRT. Las partículas se muestrean de los píxeles visibles del retrato y responden en GPU a la posición y velocidad del cursor con un campo de arrastre y turbulencia, sin crear un aro. El clic añade un impulso corto. Sus glitches usan cian, violeta, rojo, azul y verde. `Renderer.ts` limita el color al rectángulo proyectado del retrato y atenúa el realce cromático del cursor mientras se muestra la anatomía. Al soltar, la imagen se recompone desde el punto alcanzado. `Kit` libera las texturas al desmontar la escena. El renderer comprueba la intersección del puntero con los volúmenes interactivos de la escena activa y suaviza la intensidad al entrar y salir.

`src/geometry/assembly.ts` distribuye dos filas de 16 brazos a lo largo de la cinta. Los componentes repetidos comparten geometría y material mediante InstancedMesh; los casquillos curvos y los cables conservan detalle con geometrías compartidas. El shader de acabado combina reflejos estrechos y grano cepillado. La matriz de cada pieza varía con la fase de su brazo. Cinco anclajes de trabajo se proyectan desde el mundo con la cámara y `post.ts` dibuja en pantalla destellos breves naranja/rojo sobre la cinta, sin colorear el resto de la impresión monocroma. La cámara recorre el eje longitudinal de la nave y desemboca en el reactor. La prueba de composición comprueba la progresión de profundidad tanto en escritorio como en móvil.

## Idiomas, iluminación y audio

`src/config/site.ts` contiene el catálogo y el idioma inicial. `src/experience/preferences.ts` valida los valores guardados, sincroniza lang y data-theme del documento y conserva las preferencias en memoria si el navegador bloquea localStorage. Las etiquetas y los metadatos se actualizan con el idioma. La iluminación y el procesado final usan el tema sin reemplazar el Canvas. Las instrucciones para sumar idiomas están en CONTENT_AND_CONFIG.md.

`src/audio/score.ts` define la melodía, los acordes y el pulso en una cuadrícula de semicorcheas. La pieza dura 16 compases en 4/4 a 72 bpm. `music.ts` programa los eventos con el reloj del AudioContext. `ambience.ts` mezcla la partitura con el ambiente y controla el volumen de salida. El menú vuelve a estar disponible en la cabecera y el selector de volumen aparece cuando el audio está activo.

## Galería y accesibilidad

`Gallery.ts` organiza los paneles en el espacio. El raycaster toma las coordenadas del clic. Los títulos HTML proporcionan una vía equivalente para teclado y tacto. La selección comparte el mismo índice con el diálogo nativo de `ui/Projects.tsx`.

`panelVertex` curva la malla subdividida y lleva sus vértices desde la proyección de cámara hasta los límites de la pantalla. La apertura dura 0,88 segundos de animación y la vuelta 0,65. El índice expandido se retiene durante el repliegue. El cambio de obra mezcla coordenadas de la nueva y la anterior sobre la misma superficie durante 0,58 segundos. Al abrir, Lenis detiene el recorrido. El diálogo permite navegación circular, gesto horizontal y Escape. Al cerrar se restaura el foco con preventScroll.

Ante la pérdida o ausencia de WebGL2 se usa el recorrido HTML con 32 vistas WebP, ocho por combinación de tema y orientación, generadas por `scripts/posters.mjs`. El audio se inicia exclusivamente por acción explícita.

## Presupuesto y mantenimiento

Los niveles de `config/quality.ts` controlan DPR, reflejos, difusión de luces y recuentos de partículas. Auto reduce el nivel tras dos ventanas lentas consecutivas. Cada Kit conserva sus geometrías y materiales entre visitas y libera los recursos al desmontar. Los módulos de escena comparten ruido procedural y el destino de reflejos. Los clones repetidos de la fábrica usan instancing cuando corresponde.

Un solo controlador escribe la pose de cámara. Evitá crear objetos Three, listeners o geometrías dentro del bucle de render. Si agregás un recurso, definí quién lo libera y repetí la prueba de diez vueltas. La lista exacta de dependencias está en package-lock.json. La tercera iteración mantiene el mismo conjunto de dependencias.
