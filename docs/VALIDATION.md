# Validación de la tercera iteración

## Resultado del 14 de diciembre de 2026

Pasaron las 26 pruebas. Se usaron Debian 13, Node 24.22.3, npm 11.19.1 y Chromium 156 con WebGL2 mediante SwiftShader. Una copia independiente instalada mediante `npm ci --offline` con 301 paquetes de la caché local también completó `npm run verify`. La compilación normal omite el enlace de descarga de la vista privada.

| Comprobación | Resultado observado |
| --- | --- |
| ESLint, TypeScript y compilación de producción | Aprobados en las dos compilaciones |
| Pruebas de Node | 10 de 10, incluidas estructura de las traducciones, trayectoria de la fábrica y partitura |
| Playwright en producción | 16 de 16 en 3,1 minutos |
| Diez recorridos de ida y vuelta | 75 geometrías y 4 texturas contabilizadas por Three.js al final de cada vuelta con movimiento reducido |
| Cámara y composición | Nueve fotogramas diferenciados, cuatro cruces en ambos sentidos, un Canvas persistente y profundidad continua de la nave en dos formatos |
| Teclado | La primera flecha alcanzó el destino en menos de un segundo en la vista alternativa. Los destinos encadenados y los cambios de dirección coincidieron con lo solicitado |
| Puntero y cursor | En los cinco espacios la intensidad superó 0,63 al entrar y cayó por debajo de 0,08 al alejarse. El gesto sostenido dispersó el busto y se recuperó la superficie al soltar |
| Galería | La ficha ocupó la pantalla y bloqueó el desplazamiento. Recuperó la posición y el foco de origen al cerrar. Se probaron las tres obras y el gesto horizontal en 390 × 844 |
| Idiomas y temas | Inglés y oscuro al inicio. Español y claro persistieron al recargar, incluido el título de la pestaña. Cambiar las preferencias conservó el progreso y el mismo Canvas |
| Audio | Ningún oscilador previo al gesto. Tras la activación se registraron nuevas notas y señal de salida. Al silenciar, el pico medido descendió por debajo de 0,0001 |
| Diseño y accesibilidad | La interfaz clara en español quedó dentro de 360 × 800, 844 × 390 y 1280 × 780. Las reglas de axe seleccionadas pasaron en las cinco vistas alternativas en inglés oscuro y español claro y en el detalle móvil probado |
| Respaldo | 32 WebP para dos temas, dos orientaciones y ocho composiciones. Sin WebGL funcionan navegación y fichas. Perder el contexto durante una ficha conserva la obra abierta |

La primera pasada de las pruebas de preferencias y orientación detectó un título de pestaña que volvía al inglés y un salto de posición al navegar inmediatamente después de un cambio de tamaño. El título se deriva ahora del idioma activo y el controlador de desplazamiento sincroniza sus dimensiones durante el cambio de tamaño. Las dos pruebas pasaron por separado y en la ejecución completa.

## Evidencia visual

Las 35 capturas de `docs/captures/v3` permiten comparar la versión oscura en inglés (scene), el tema claro en español (cl), el formato vertical (clm) y las fichas (art, project y detail). Las secuencias frame y hover documentan los cruces y el puntero sobre las cinco composiciones. Dissolve y reform muestran la dispersión y el retorno del busto. Se revisaron los encuadres, el relieve de las facciones, la lectura de los controles, la perspectiva de la cinta y los bordes entre escenas. Las pruebas automáticas de imagen miden el contraste y la variación de los píxeles.

Se conservan las capturas de v1 y v2 como referencia histórica. Las capturas de documentación quedan fuera de los recursos que carga la aplicación.

## Límites de las pruebas

- SwiftShader usa CPU. Falta medir la fluidez y el consumo en GPU física, iOS y Android. Los recuentos de Three.js no cubren toda la memoria del navegador.
- La emulación táctil y las reglas de axe requieren una revisión adicional con dispositivos físicos y lector de pantalla. Se midió la salida de Web Audio sin evaluar la mezcla en altavoces.
- La versión de Fiber genera un aviso de obsolescencia de THREE.Clock que conviene revisar al actualizar dependencias.
- La escultura es una interpretación original estilizada. Las obras son conceptos y la identidad y el contacto requieren datos reales antes de publicar.
