# The Human Element · revisión 18

- La compilación final completó `npm run verify` y `npm run format:check`. Pasaron 27 pruebas unitarias, incluidas las de pausa entre capas, reanudación, movimiento reducido y tiempo de pulsación.
- Pasaron las 34 pruebas de `npm run test:e2e`. Después del ajuste de opacidad se volvieron a ejecutar sobre la compilación final las tres pruebas del rostro y la de transiciones reversibles. Pasaron las cuatro. Se verificaron las peticiones de las tres texturas locales y la ausencia de peticiones de las mallas antiguas.
- Se regeneraron las 40 vistas con `npm run posters` y se comprobaron las dimensiones de cada archivo. Solo cambiaron las cuatro del rostro, a 1680 × 1000 y 660 × 1320 en ambos temas.

Las comparativas reúnen fotogramas del lienzo capturados durante una pulsación sostenida. Cada columna usa el mismo recorte. La cámara terminó de entrar en la escena antes de empezar la prueba.

- [Escritorio oscuro a 1400 × 850, con la tecla +](captures/v18/desktop.jpg).
- [Móvil claro a 390 × 844, con tacto simulado en +](captures/v18/touch.jpg).
- Fotogramas completos de [mármol](captures/v18/marble.jpg), [piel](captures/v18/skin.jpg), [músculos y tendones](captures/v18/muscles.jpg), [cráneo](captures/v18/skull.jpg) y [polvo](captures/v18/dust.jpg).

Se compararon la posición de los ojos y las órbitas, la base de la nariz, la boca y la mandíbula. Los contornos del pelo, la bóveda craneal y el cuello cambian con el material. Los tres derivados del retrato son interpretaciones artísticas. La proyección 2.5D conserva la vista de referencia durante el giro limitado de la escena.

La duración nominal hasta el cráneo es de 2 s y hasta la desaparición completa es de 3,5 s. Cuando un fotograma tarda demasiado, la secuencia reserva una imagen de cada etapa antes de alcanzar la siguiente. El tiempo visible puede aumentar en equipos lentos. La emulación de tacto y el renderizado por software no miden el rendimiento en teléfonos físicos.

Se usó el Chrome instalado en Windows con SwiftShader y el parámetro `CHROMIUM_PATH`. En la primera comprobación vertical, el toque en «+» movía la cámara y el fondo claro atravesaba las sombras del mármol. Se corrigió el desplazamiento al tocar el control y se verificó que la posición de cámara se mantuviera durante el gesto. Se repitieron las capturas con el interior de la imagen opaco hasta la fractura, en ambos temas. La serie de diez recorridos registró 108 geometrías y 55 texturas al terminar cada vuelta.

# Laberinto, recorrido entre escenas y rostro · revisión 17

La ruta guiada mide 74,82 m. La posición del visitante en exploración libre se calcula en el plano del laberinto, con colisiones y giro independientes de la rueda. Las pruebas unitarias recorren la ruta en ambos sentidos y comprueban los pasillos laterales, las columnas, el borde y el retroceso desde el agua.

- `npm run verify` completó ESLint, TypeScript, las 23 pruebas unitarias y la compilación de producción. Next generó las nueve páginas estáticas. El sitio usa un Canvas persistente de Three.js con Timer y define metadataBase a partir del dominio configurado, el entorno de despliegue o la dirección local.
- La primera ejecución de `npm run test:e2e` aprobó 31 de 32 pruebas. El rango de luminosidad del pasillo en la posición 1,00 fue de 64 frente al mínimo de 80. Tras ajustar la luz sobre las superficies y el suelo, pasó la comprobación original en la nueva compilación. Se mantuvo el umbral.
- En la compilación final se repitieron las nueve pruebas de contraste y transiciones reversibles, rostro, laberinto y navegación lateral. Pasaron las nueve en Chromium con SwiftShader. El recorrido desde la ciudad hacia el laberinto, el cambio de destino a mitad de transición, la tecla + y el regreso hacia la ciudad se probaron en una misma sesión. En esa sesión no aparecieron los avisos de metadataBase ni de THREE.Clock.
- Se agregó y ejecutó una décima prueba de navegador sobre la compilación final. En `tests/labyrinth.spec.ts`, el caso `keyboard alone` llegó desde el arco hasta el reflejo recorriendo los ocho giros con pulsaciones de flechas y WASD. La prueba observó las coordenadas de la cámara sin escribirlas y sin ajustar la posición de la página.
- La pasada completa también comprobó diez idas y vueltas seguidas. El conteo al final de cada una se mantuvo en 107 geometrías y 53 texturas. Es una comprobación de estabilidad de recursos, sin medición de FPS en hardware físico.
- Se comprobaron las pulsaciones sostenidas sobre el rostro y sobre «+», las partículas al desprenderse el mármol y el tejido, la aparición del cráneo, la disolución final y la reconstrucción. La pulsación tiene prioridad sobre el efecto local del puntero.
- El recorrido con dos contactos simultáneos se ejecutó con eventos táctiles de Chromium. Se comprobó el permiso voluntario y el cierre de una cámara simulada. Queda por evaluar el seguimiento de rostros reales con distintas luces y la fluidez en dispositivos físicos. La alternativa sin detector nativo estima la presencia de una cara a partir del color y el contraste.
- En una pantalla vertical, el encuadre de frente prioriza el círculo y el altar. Para ver los relieves laterales se gira la vista. El relieve, la mano y el retrato alternativo se generan dentro del proyecto.
- Se regeneraron los 40 respaldos WebP de las siete escenas y las tres obras en ambos temas y orientaciones. Se verificó la resolución de cada archivo, 1680 × 1000 para escritorio y 660 × 1320 para móvil. La revisión visual dejó 20 capturas y no registró errores de navegador.

En [las capturas de la revisión 17](captures/v17) se pueden comparar el [pasillo](captures/v17/lab-1.000.jpg), la [sala](captures/v17/lab-1.710.jpg), el [apoyo de la mano](captures/v17/lab-1.810.jpg), la [vista vertical](captures/v17/phone-1.810.jpg) y la transformación del [mármol](captures/v17/portrait.jpg) en [tejido](captures/v17/anatomy.jpg), [hueso](captures/v17/skull.jpg) y [polvo](captures/v17/dust.jpg).

# Validación del recorrido libre y el altar

- `npm run verify` completó ESLint, TypeScript, 18 pruebas unitarias y la compilación de producción.
- La ejecución completa de Playwright aprobó 27 de 30 pruebas. Se corrigieron las tres incidencias observadas y las nueve pruebas de laberinto, opciones y navegación pasaron al repetirlas. Tras ajustar el inicio del movimiento de llegada, la prueba del menú volvió a pasar por separado.
- Se regeneraron las 40 vistas de respaldo y se guardaron capturas en `docs/captures/v16`. La revisión automatizada del navegador no informó errores de consola.
- La cámara se comprobó con un flujo de video simulado. Quedan pendientes la cámara física y la fluidez en teléfonos con GPU real. La mano, los relieves y el retrato alternativo son modelos generados en el proyecto.

# Validación del arco sin iluminación RGB

- El arco usa el material de hormigón compartido en ambas escenas. Se retiraron su barra luminosa, el resplandor y el tratamiento cromático específico.
- `npm run verify` y las 27 pruebas de `npm run test:e2e` finalizaron correctamente.
- Se regeneraron los respaldos de la ciudad y del laberinto. La captura del arco está en `docs/captures/v12/altar-0.89.jpg`.

# Validación del altar y del recorrido inverso

- `npm run verify` completó lint, TypeScript, 16 pruebas unitarias y la compilación.
- La suite E2E aprobó 26 de 27 pruebas en la corrida completa. La prueba restante dependía de observar una animación breve. Se ajustó para registrar sus cambios desde el inicio y pasó al repetirla individualmente.
- Se comprobó el recorrido por teclado en ambos sentidos, el desplazamiento inverso con rueda y la captura simulada en móvil con detención de la cámara.
- Las capturas de revisión están en `docs/captures/v12`. Queda pendiente probar la cámara física y el rendimiento de las reflexiones en teléfonos reales.

# Validación de las transiciones del laberinto

- La planta y la cámara comparten una trayectoria continua entre la ciudad y The Entrance, también al recorrerla en sentido inverso.
- Se regeneraron las cuatro vistas de respaldo del laberinto. Los encuadres de revisión están en `docs/captures/v11`.
- Las pruebas unitarias cubren la continuidad de las poses y la trayectoria. La prueba de navegación cubre ambos sentidos.
- La revisión se realizó con Chromium y gráficos por software. Queda pendiente medir la fluidez en dispositivos con GPU física.
- `npm run verify` completó ESLint, TypeScript, 16 pruebas unitarias y la compilación de producción.
- `npm run test:e2e` completó las 24 pruebas sobre la compilación final. Los diez recorridos de ida y vuelta mantuvieron estable el recuento de recursos gráficos.
- El movimiento de llegada usa tiempo real para conservar su duración cuando el renderizado es lento.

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

## Iteración visual — 14 de diciembre de 2026

Se refinó el selector de idioma con una placa oscura y translúcida, borde naranja y código tipográfico monoespaciado, manteniendo el `<select>` nativo. Se retiraron el rótulo introductorio, el contador repetido y la llamada redundante para avanzar; la navegación por escenas, el menú y los controles esenciales siguen disponibles. La calidad continúa adaptándose automáticamente y el movimiento reducido respeta la preferencia del sistema.

El busto conserva geometría generada en el proyecto. Se aumentó la resolución de la malla facial, se añadió una asimetría leve y se separó el material del cabello para dar más lectura a los rizos. El sombreado ahora muestra mejor los volúmenes de piedra oscura y reflejos violetas discretos. La inspección con el puntero gira la cabeza; el gesto sostenido conserva la dispersión y reconstrucción.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y compilación de producción |
| `npm run test:e2e` | 16 de 16 aprobadas en la última ejecución completa (3,2 minutos) |
| Respaldos estáticos | Regenerados los 32 WebP con la compilación de producción actualizada |
| Evidencia visual | Cinco capturas actuales en `docs/captures/v4`: escena, giro, dispersión, reconstrucción y selector en español |

En dos ejecuciones completas anteriores hubo un fallo intermitente: una sincronización inicial del desplazamiento y un clic del panel 3D por coordenadas. Ambos casos pasaron al repetirse individualmente, y la ejecución completa posterior pasó sin fallos. Las pruebas se realizaron con Chrome del sistema y SwiftShader; no equivalen a medir una GPU física.

### Evidencia visual

![Busto en reposo y selector de idioma](captures/v4/scene1.jpg)

![Dispersión del busto](captures/v4/dissolve.jpg)

![Busto reconstruido con la malla de revelado](captures/v4/reform.jpg)

![Inspección del busto con el puntero](captures/v4/inspect-turn.jpg)

![Selector de idioma en español](captures/v4/language-es.jpg)

### Límites de esta iteración

- El busto es una interpretación procedural estilizada inspirada en la referencia; no alcanza fotorealismo ni reproduce la imagen. No se incorporó la fotografía ni un modelo externo, conforme a la dirección de recursos del proyecto.
- La revisión de fluidez en GPU física y en dispositivos iOS y Android sigue pendiente. La captura y las pruebas E2E usaron Chrome 158.0.8127.108 con SwiftShader, que utiliza CPU.
- La compilación muestra un aviso no bloqueante porque Next.js encuentra `package-lock.json` en `C:\Users\admin`, fuera de la raíz Git del proyecto. No se modificó la configuración para ocultar ese aviso.

## Iteración 5 — retrato de referencia, 14 de diciembre de 2026

The Human Element dejó de generar una anatomía facial. Usa el retrato que compartió el usuario, recortado a rostro y cuello y convertido a WebP de 1200 × 1800 (318 KB). La textura se carga desde `site.portrait`; una malla subdividida aplica un desplazamiento leve desde la luminancia. El mismo retrato alimenta el wireframe y el muestreo de partículas. GLSL añade los cortes de glitch y la máscara de disolución. La inspección con el puntero y los gestos de scroll conservan el giro; mantener pulsado dispersa la imagen y soltarla la recompone.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y compilación de producción |
| `npm run test:e2e` | 16 de 16 aprobadas en 2,9 minutos con Chrome 159.0.8154.59 y SwiftShader |
| Recurso del retrato | HTTP 200; ninguna excepción JavaScript ni error de consola del shader en la comprobación visual |
| Interacción | El puntero superó 0,6 de proximidad; la disolución superó 0,9 y regresó por debajo de 0,01 al soltar |
| Estabilidad de recursos | 60 geometrías y 5 texturas tras diez recorridos de ida y vuelta; el Canvas sigue siendo único |
| Respaldo estático | Regenerados los 32 WebP de cinco escenas y tres obras en dos temas y orientaciones |
| Evidencia visual | Capturas nuevas en `docs/captures/v5` |

### Evidencia visual

![Retrato y wireframe en reposo](captures/v5/portrait.jpg)

![Wireframe y glitch al inspeccionar el retrato](captures/v5/wireframe-glitch.jpg)

![Disolución parcial en partículas](captures/v5/dissolving.jpg)

![Imagen disuelta](captures/v5/disintegrated.jpg)

![Retrato reconstruido](captures/v5/reformed.jpg)

![Selector en español](captures/v5/selector-es.jpg)

### Límites de esta iteración

- El rostro visible es la imagen de referencia, no un modelo 3D completo. La profundidad derivada de luminancia permite una rotación de inspección limitada; no hay una vista real de perfil o reverso.
- Chrome con SwiftShader utiliza CPU. El rendimiento en GPU física, iOS y Android requiere revisión adicional.
- El retrato aportado por el usuario es la única imagen externa incluida; el resto de la experiencia permanece generado localmente.

## Iteración 6 — fábrica de metal cepillado y chispas, 15 de diciembre de 2026

Se afinó The Machine sobre la composición existente: los pórticos, barras de soporte y líneas de trabajo ahora son más delgados; los brillos especulares son más estrechos y discretos, y las superficies repetidas tienen grano metálico fino. Los casquillos de los brazos y sus mangueras usan curvas de mayor resolución. La iluminación del reactor quedó más contenida. Cinco puntos de trabajo siguen la proyección de la cámara y el compositor dibuja destellos breves naranjas y rojos sobre la cinta, sin teñir el resto de la imagen monocroma. No se añadieron modelos externos ni dependencias.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y compilación de producción |
| `npm run test:e2e` | 16 de 16 aprobadas en la ejecución completa final con Chrome 159 y SwiftShader |
| `npm run posters` | Regeneradas las 32 vistas WebP para cinco escenas, tres obras, dos temas y dos orientaciones |
| Render en movimiento | The Machine activa, chispas naranja/rojo visibles en el canvas; sin errores de página ni de consola en la captura |
| Estabilidad de recursos | 60 geometrías y 5 texturas después de diez vueltas; un solo Canvas |
| Evidencia visual | `docs/captures/v6/factory-live.jpg` |

Una ejecución E2E inicial abrió otra ficha al hacer clic por coordenadas en la galería. Ese caso pasó al repetirse individualmente y la ejecución completa posterior pasó 16/16. Las pruebas usaron Chrome del sistema con SwiftShader; el rendimiento en GPU física y dispositivos móviles reales queda pendiente. La compilación mantiene el aviso de Next.js porque `package-lock.json` está fuera de la raíz Git del proyecto.

![The Machine con materiales atenuados y líneas finas](captures/v6/factory-live.jpg)

## Iteración 7 — respuesta cyberpunk del retrato, 15 de diciembre de 2026

La inspección con el puntero ahora es local: las partículas próximas se separan de la silueta, se desplazan hacia afuera y aumentan de tamaño. El rostro gana giro de guiñada e inclinación según el punto de contacto. El wireframe y la imagen activan aberración cromática cian/magenta, bandas de glitch y una emisión violeta tenue mientras el puntero está sobre el retrato. El compositor rescata esos canales solo en The Human Element, sin cambiar la salida monocromática de las otras escenas. El gesto sostenido de dispersión/reconstrucción permanece intacto; el giro y los efectos de hover respetan movimiento reducido.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y compilación de producción |
| `npm run test:e2e` | 16 de 16 aprobadas en la ejecución completa final con Chrome 159 y SwiftShader |
| `npm run posters` | Regeneradas las 32 vistas WebP con el build final |
| Hover del retrato | Proximidad 1.000; sin errores JavaScript; captura en `docs/captures/v7/portrait-hover.jpg` |
| Compatibilidad | Se probaron recorrido, disolución/reconstrucción, movimiento reducido, alternativa sin WebGL y único Canvas |

Una ejecución completa anterior tuvo un fallo de sincronización al volver desde el menú a otra escena, y la repetición aislada volvió a detenerse en The Human Element. La ejecución completa posterior pasó los 16 casos. Se deja constancia de esa intermitencia observada bajo Chrome con SwiftShader; la fluidez en GPU física y dispositivos móviles reales sigue pendiente. La compilación mantiene el aviso de Next.js porque detecta `package-lock.json` en `C:\Users\admin`, fuera de la raíz Git del proyecto.

![Inspección cyberpunk del rostro con el puntero](captures/v7/portrait-hover.jpg)

## Iteración 8 — disolución localizada y limpieza de interfaz, 15 de diciembre de 2026

El hover ya no extiende wireframe sobre toda la cara: solo la zona cercana al cursor se fragmenta, muestra malla y desplaza partículas hacia afuera. Las bandas CRT alternan cian, violeta, rojo, azul y verde sobre la imagen, con color preservado solo mientras el puntero está sobre el rostro. El retrato en reposo gana detalle tonal sin superponer una retícula global. El gesto sostenido sigue dispersando y reconstruyendo la imagen completa.

La barra lateral queda como única navegación visual entre escenas. Se quitó el diálogo de menú duplicado, el rótulo «Sound on/off» y el ajuste de volumen visible, la frase de cierre, la edición redundante sobre la ficha y las etiquetas de texto junto a los iconos «×». El audio sigue bajo activación explícita y las funciones de cerrar diálogos conservan botones compactos accesibles; las obras siguen teniendo flechas, teclado, gesto horizontal y Escape.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y build de producción |
| `npm run test:e2e` | 16 de 16 aprobadas con Chrome 159 y SwiftShader (5,8 min) |
| `npm run posters` | Regeneradas las 32 vistas WebP para temas y orientaciones |
| Retrato en reposo y hover | Proximidad 1.000; sin errores JavaScript. Capturas en `docs/captures/v8` |
| Navegación y controles | Pasaron galería, cierres, rail, sonido bajo demanda, touch, movimiento reducido, contraste y alternativa sin WebGL |

Las primeras corridas señalaron dos efectos de los cambios esperados: el filtro de color elevaba cromaticidad durante una transición y retirar la retícula en reposo reducía demasiado el contraste medido. Se limitó la cromaticidad al hover y se ajustó el tono del retrato; la prueba de transición aislada y la suite completa final pasaron. Las comprobaciones visuales automatizadas usaron SwiftShader, no GPU física.

![Retrato sin wireframe global en reposo](captures/v8/portrait-rest.jpg)

![Descomposición localizada con partículas y glitch CRT](captures/v8/portrait-hover.jpg)

## Iteración 9 — busto 3D híbrido y retorno a inicio, 16 de diciembre de 2026

The Human Element combina el retrato aportado por el usuario con una malla frontal subdividida y relieve programático para frente, pómulos, cuencas, nariz y labios. El contorno de respaldo se calcula desde la misma máscara y espacio de color del shader, para cubrir las zonas oscuras del rostro sin extender el fondo rectangular. Cráneo, cuello, orejas, recogido y mechones posteriores usan geometría de Three.js y comparten la disolución del gesto sostenido. Las partículas se muestrean sobre la superficie curvada. Se conservaron el glitch CRT multicolor, el wireframe localizado y la respuesta al puntero.

Las láminas adjuntas se usaron como referencias visuales de proporción y vistas; no se incorporaron al sitio ni al build.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y compilación de producción |
| `npm run test:e2e` | 16 de 16 aprobadas en 5,9 min con Chrome y SwiftShader |
| `npm run posters` | Regeneradas las 32 vistas WebP para cinco escenas, tres obras, dos temas y dos orientaciones |
| Dispersión y puntero | Aprobados hover, malla localizada y dispersión/reconstrucción sostenida |
| Estabilidad de recursos | 67 geometrías y 5 texturas estables tras diez vueltas; un solo Canvas |
| Retorno a inicio | El botón de marca usa el salto existente de 480 ms; el recorrido de cinco escenas pasó en la corrida final |

![The Human Element con el retrato curvado en reposo](../public/stills/wide1.webp)

![The Human Element en tema claro](../public/stills/light-wide1.webp)

### Límites de esta iteración

- Es un busto híbrido: el retrato del usuario sigue siendo la fuente visual de la superficie frontal; el relieve y los volúmenes posteriores se generan en la aplicación. No es una escultura anatómica de alta resolución con detalle independiente en perfil y nuca.
- La suite de navegador usó SwiftShader por CPU. Rendimiento y lectura de la silueta en GPU física, iOS y Android requieren revisión en dispositivos reales.
- La compilación conserva el aviso no bloqueante de Next.js por `C:\Users\admin\package-lock.json`, fuera de la raíz Git del proyecto.

## Iteración 10 — rostro integrado en malla 3D continua, 17 de diciembre de 2026

Se sustituyó la superficie fotográfica separada y los volúmenes de relleno por un busto cerrado de 360° generado como una única malla. El mismo perfil paramétrico define cráneo, rostro, orejas, cuello, hombros, relieve posterior del pelo y recogido; el retrato existente se proyecta sobre la zona frontal de esa superficie. Se ajustaron los relieves de órbitas, cejas, nariz, pómulos, labios, mentón y mandíbula al espacio UV real de la imagen. La textura conserva su resolución y luminancia escultórica.

Las partículas se siguen muestreando desde el retrato y se colocan sobre la superficie curvada. Dispersión, reconstrucción, pulso al clic, hover localizado, wireframe y glitches cromáticos continúan sobre la cara. El shader abandona esos cálculos al llegar a la zona posterior del busto para limitar el coste. La geometría se conserva como una malla y no se agregaron modelos ni recursos externos.

| Comprobación | Resultado observado |
| --- | --- |
| Rama | `change-in-face` |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y build de producción |
| `npm run test:e2e` | 15/16 aprobadas en 5,5 min con Chrome y SwiftShader; el recorrido WebGL falló una vez al abrir la ficha por coordenada y recibir `Digital Systems` en lugar de `Artificial Intelligence` |
| Repetición aislada del recorrido WebGL | `npx playwright test tests/journey.spec.ts:13`: 1/1 aprobada en 59,2 s |
| Corrida E2E completa previa al ajuste de coordenadas del hover | 16/16 aprobadas en 5,9 min |
| Estabilidad de recursos | 60 geometrías y 5 texturas en cada una de diez vueltas; un Canvas persistente |
| Interacciones | Pasaron puntero, partículas, malla localizada, dispersión, transición en ambos sentidos, móvil, modo reducido y fallback sin WebGL |
| `npm run posters` | Regeneradas las 32 capturas WebP para escenas, obras, temas y orientaciones |

![The Human Element actualizado en tema oscuro](../public/stills/wide1.webp)

![The Human Element actualizado en tema claro](../public/stills/light-wide1.webp)

### Límites de esta iteración

- El volumen de 360° y el pelo posterior son una escultura paramétrica procedural; la identidad y microdetalle frontal siguen viniendo del retrato del usuario. No es un escaneo ni una malla de escultura de producción con topología manual.
- La comprobación de navegador se ejecutó con SwiftShader. Rendimiento y lectura del perfil en GPU física y móviles requieren validación en esos dispositivos.
- La selección de obra por coordenada fija tuvo una discrepancia intermitente durante una corrida completa: se abrió la primera tarjeta, pero la aserción esperaba otra. El recorrido completo pasó al repetirse de forma aislada; conviene estabilizar esa prueba usando el botón accesible de la obra esperada.
- El build conserva el aviso no bloqueante de Next.js por `C:\Users\admin\package-lock.json`, fuera de la raíz Git del proyecto.

## Iteración 11 — retrato 2.5D estable, 17 de diciembre de 2026

Se retiró la malla paramétrica de 360° incorporada en la iteración anterior, que deformaba el perfil y añadía volumen detrás de la coronilla. The Human Element vuelve a usar el retrato original como textura sobre un plano subdividido con relieve 2.5D suave, derivado de la luminancia de la propia imagen y limitado a 0,052 unidades; el cursor añade solo 0,035 unidades localmente durante la interacción. No se añaden cráneo, nuca ni pelo sintéticos; el detalle de cabello visible sigue procediendo del retrato aportado.

El muestreo inicial de partículas comparte esa misma profundidad. El giro que responde al cursor quedó atenuado para reducir el escorzo del plano. Los desgarros CRT aleatorios ahora dependen del hover, mientras siguen disponibles partículas, wireframe localizado, paleta multicolor, pulso y dispersión/reconstrucción sostenida. La silueta y el microdetalle en reposo permanecen en la textura.

| Comprobación | Resultado observado |
| --- | --- |
| Rama | `change-in-face` |
| `npm run verify` | Aprobado: ESLint, TypeScript, 10 pruebas unitarias y compilación de producción |
| `npm run test:e2e` | 16/16 aprobadas en la corrida final con Playwright y SwiftShader; 9,5 min |
| `npm run posters` | 32 vistas regeneradas con el build final para cinco escenas, tres obras, dos temas y dos orientaciones |
| Revisión visual | Revisadas las vistas oscura horizontal y vertical y la clara horizontal; no aparece la geometría de relleno posterior. |
| Interacción | Pasaron hover, dispersión/reconstrucción, transiciones, reducción de movimiento y fallback sin WebGL |

Una corrida intermedia de E2E falló la aserción de asentamiento por un valor residual de `data-take=0.008` tras 15 s, mientras el shader realizaba cuatro lecturas extra de textura por vértice. Se eliminó ese coste: el relieve suave usa la luminancia ya disponible. La corrida E2E completa posterior pasó 16/16. El build conserva el aviso no bloqueante de Next.js por `C:\Users\admin\package-lock.json`, fuera de la raíz Git.

### Límites de esta iteración

- Es una imagen con relieve 2.5D, no una cabeza 3D: las vistas de perfil siguen mostrando una superficie delgada. Esta decisión evita geometría inventada detrás del retrato.
- Los stills se comprobaron con SwiftShader por CPU. Falta medir el rendimiento y el relieve en GPU física y dispositivos móviles.

![The Human Element 2.5D en tema oscuro](../public/stills/wide1.webp)

![The Human Element 2.5D en tema claro](../public/stills/light-wide1.webp)


## Quinta iteración — intro Geometría imposible

La intro se genera en tiempo real con WebGL. La cámara recorre seis planos durante aproximadamente 32 segundos, con cruce de la proyección, caída y frenado frente al acceso al laberinto. Al terminar la reproducción continúa hacia La entrada. La rueda sobre la escena modifica el campo visual. El arrastre horizontal, el control de tiempo y las flechas izquierda y derecha permiten recorrer la toma en ambos sentidos.

La ciudad usa materiales procedurales de hormigón y vidrio, iluminación local, pavimento húmedo, lluvia, señalética, humo y fuego. Los edificios se mueven lentamente. El audio opcional conserva el ambiente grave y agrega acentos breves durante el recorrido y la llegada.

| Comprobación | Resultado observado |
| --- | --- |
| npm run verify | Aprobados ESLint, TypeScript, 11 pruebas de Node y compilación de producción |
| npm run test:e2e | 17 de 17 aprobadas en 5,4 minutos con Chromium y gráficos por software |
| Intro | Probados pausa, desplazamiento en ambos sentidos, zoom, navegación y vistas reducidas |
| Respaldos | 36 WebP generados para los dos temas y las dos orientaciones |
| Evidencia visual | Siete capturas en docs/captures/v5, desde el horizonte hasta la plaza |

La ciudad mantiene una estética de render 3D estilizado. La iluminación y las texturas son procedurales. Falta evaluar el rendimiento en GPU física y dispositivos móviles reales.

## Geometría imposible — revisión de la ciudad

La apertura dura 48 segundos en reproducción. El recorrido sigue siendo reversible y conserva pausa, desplazamiento y zoom. Las torres móviles cambian de altura, mientras los ascensores recorren los muros a distintas velocidades.

Se incorporaron materiales de hormigón y pavimento derivados de las referencias aportadas, pintura sobre fachadas, proyecciones, más lluvia y ondas de impacto sobre el suelo. Los edificios, los puentes y los detalles cercanos conservan geometría 3D. Las figuras holográficas y el horizonte distante usan imágenes procesadas.

| Comprobación | Resultado |
| --- | --- |
| `npm run verify` | Aprobados ESLint, TypeScript, 11 pruebas unitarias y compilación |
| `npm run test:e2e` | 17 de 17 aprobadas en 7,3 minutos con Chromium y gráficos por software |
| `npm run posters` | 36 vistas alternativas regeneradas desde la compilación local validada |
| Revisión de imágenes | Encuadres de apertura, aproximación, caída y llegada al laberinto |

### Límites

La figura holográfica se proyecta sobre un plano y el horizonte distante usa una imagen compuesta. La apariencia depende del ángulo de cámara. Falta medir la fluidez y revisar la iluminación en una GPU física y en móviles reales.

![Horizonte de la ciudad](captures/v6/city-horizon.jpg)

![Caída entre edificios](captures/v6/city-descent.jpg)

![Llegada al laberinto](captures/v6/city-arrival.jpg)


## Ciudad — fachadas y pavimento de referencia

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | ESLint, TypeScript, 11 pruebas y compilación aprobados |
| `npm run test:e2e` | 17 de 17 aprobadas en 7,4 minutos con Chromium y gráficos por software |
| Vistas de respaldo | Cuatro vistas de ciudad regeneradas para ambos temas y orientaciones |
| Capturas | Cinco encuadres revisados desde la compilación final en `docs/captures/v7` |

### Límites visuales

Las figuras se representan mediante recortes animados en planos y tienen una perspectiva limitada. Los edificios son volúmenes 3D con superficies derivadas de ilustraciones. Falta comprobar el rendimiento en GPU física y móviles reales.

![Horizonte](captures/v7/city-horizon.jpg)

![Aproximación](captures/v7/city-approach.jpg)

![Caída](captures/v7/city-descent.jpg)

![Llegada](captures/v7/city-arrival.jpg)


## Iteración 12 — propuesta de valor, navegación y carga, 29 de diciembre de 2026

El hero conserva “Impossible Geometry.” y ahora explica en el primer pantallazo que Strata es un estudio creativo de diseño digital, desarrollo web interactivo y experiencias visuales. Sumé CTA de contacto y una bajada/acción contextual por escena. El recorrido de la ciudad pasó de 48 a 18 segundos; los controles de la intro se habilitan al terminar de cargar la escena y la interfaz, el texto y el póster siguen visibles durante esa carga. En calidad baja, la lluvia usa menos partículas.

La cabecera separa **Scenes / Escenas** de **Pages / Páginas**. Las seis escenas muestran propósito y descripción; Home, About, Contact, Articles, Tools y Credits tienen rutas estáticas con copy placeholder. Los enlaces de escena admiten `/#scene-N`. El footer adapta iconos sociales grises a ambos temas. Los formularios validan los campos y preparan un borrador `mailto:`; no existe un servicio de envío.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobados ESLint, TypeScript, 12 pruebas unitarias y build de producción |
| `npm run test:e2e` | 19 de 19 aprobadas en 7 minutos con Chromium y SwiftShader |
| Navegación directa `/#scene-4` | Aprobada en una prueba aislada posterior |
| Accesibilidad | Axe pasó en las seis escenas; menú, páginas y títulos localizados pasaron Playwright |
| Recursos | Diez recorridos mantuvieron el Canvas en `89/50` |
| Rutas | Home y cinco páginas de contenido prerenderizadas/SSG |

El dominio canónico depende de `NEXT_PUBLIC_SITE_URL`; hasta configurarlo, Next informa que usa `http://localhost:3000` como base para resolver imágenes sociales y no emite canonical absoluto. Reemplazá el correo y las seis URL sociales `REPLACE_WITH_...` en `src/config/site.ts`. Las páginas secundarias y los tres proyectos siguen siendo muestras editables.

No regeneré `public/stills` ni `docs/captures`: ya había nueve imágenes modificadas localmente y se conservaron. La reducción de lluvia afecta calidad baja; hay que generar y revisar las vistas verticales de ciudad si se decide actualizar esos recursos. La prueba usa gráficos por software y no mide una GPU física ni un teléfono real.


## Iteración 13 — páginas editoriales y títulos de tablero, 29 de diciembre de 2026

About, Contact, Articles, Tools y Credits ahora tienen una imagen local con texto alternativo, título, descripción y dos subsecciones de contenido de muestra en inglés y español. Las imágenes salen de los renders que ya existían en `public/stills`; no se añadieron fotografías ni recursos externos. Instrument Serif y Manrope se solicitan de forma asíncrona a Google Fonts solo en las páginas editoriales, con fallbacks locales; Space Grotesk, Inter e IBM Plex Mono siguen locales. Los encabezados de página y subsección forman su frase carácter a carácter y respetan movimiento reducido. El menú ya no repite los resúmenes de escena, las páginas evitan CTAs duplicados con la cabecera y el CTA fijo desaparece al llegar a The Exit.

El modo claro usa grafito para títulos editoriales y conserva naranja en los acentos. En Contact se oculta el enlace de cabecera que apuntaría a la misma página del formulario.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobados ESLint, TypeScript, 12 pruebas unitarias y build de producción |
| `npm run test:e2e` | 22 de 22 aprobadas en 7 minutos con Chromium y SwiftShader; tras limitar las fuentes remotas a páginas editoriales, las cinco pruebas de `pages.spec.ts` pasaron nuevamente |
| Páginas | Aprobadas imágenes con alt, dos secciones por página, idioma, overflow móvil, tema claro y giro de caracteres |
| Navegación | Menú separado de escenas/páginas; índice `00` visible; el CTA de cabecera se oculta en The Exit |
| Movimiento | La prueba de intro, extendida a 240 s para SwiftShader, pasó en la corrida completa |

Las fuentes editoriales requieren conexión para cargar Google Fonts; si la solicitud falla, se usan las pilas serif y sans de respaldo. El dominio canónico depende de `NEXT_PUBLIC_SITE_URL`; sin esa variable Next usa `http://localhost:3000` como base de Open Graph y Twitter. Las vistas de página reusan renders locales y los textos continúan marcados como contenido para completar.


## Iteración 14 — giro de letras y limpieza de navegación, 29 de diciembre de 2026

El tablero recorre glifos dentro de celdas segmentadas con una línea central visible, mantiene el ancho de cada carácter y rota el glifo en un ángulo legible antes de fijarlo en secuencia. Se aplica a los títulos de las páginas editoriales y sus subsecciones; no a los títulos de escenas. La prueba comprueba el fondo de la celda, la transformación, el cambio de carácter y el estado final. Movimiento reducido deja el texto asentado.

El menú Pages omite Home porque llega al mismo destino que `00 Impossible Geometry`; la marca y la primera escena ya vuelven al inicio. El CTA del hero ocupa la apertura; el CTA fijo aparece en las escenas intermedias y desaparece tanto al inicio como en The Exit. Quité el lema repetido del footer y el rótulo que duplicaba el nombre de cada página.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobados ESLint, TypeScript, 12 pruebas unitarias y build después del último ajuste de contenido |
| `npm run test:e2e` | 22 de 22 aprobadas en 9,4 minutos con Chromium y SwiftShader antes del último ajuste visual de las celdas |
| `tests/pages.spec.ts` | 5 de 5 aprobadas después del ajuste visual; CSS de celda y giro, menú, CTA y letras que cambian antes de asentarse |

La prueba E2E completa usa renderizado por software. Falta validar sensación visual, estabilidad de fuentes y rendimiento del Canvas en un teléfono con GPU física.


## Iteración 15 — tablero sin placas y escenas seleccionadas, 29 de diciembre de 2026

`FlipText` ahora se comparte entre páginas y la experiencia. Anima títulos de las escenas Impossible Geometry, The Human Element, Selected Works y The Machine; también anima una palabra del copy en Impossible Geometry y Selected Works. El tablero no pinta recuadros: superpone cada glifo sobre un carácter invisible del mismo ancho y deja espacios reales para el ajuste de línea. El ciclo corre en intervalos de 48 ms mediante actualizaciones directas del glifo, sin render React por fotograma; IntersectionObserver inicia la secuencia cuando el texto entra en pantalla.

| Comprobación | Resultado observado |
| --- | --- |
| `npm run verify` | Aprobados ESLint, TypeScript, 12 pruebas unitarias y build de producción |
| `tests/pages.spec.ts` | 6 de 6 aprobadas: páginas, menús, escenas, copy, ausencia de bordes y cambio visible de caracteres |
| Tema claro móvil/apaisado | 1 de 1 aprobada después de corregir los saltos de línea en títulos con letras animadas |
| Suite E2E completa | 22 de 23 en la última corrida; la aserción restante consultaba un transform después de que la letra se asentara. Se reemplazó por comprobaciones de glifos cambiantes y estilos sin placas. La suite completa no se volvió a correr tras ese ajuste. |

El browser usa SwiftShader en esta máquina; los tiempos de pruebas WebGL varían y llegan a varios minutos en recorridos repetidos. La prueba de páginas confirma el ciclo de glifos; una revisión visual en dispositivo físico todavía ayudaría a ajustar la cadencia final.

# Reproducción automática y navegación sin saltos de interfaz

- La ciudad se reproduce automáticamente y continúa al pasaje. Se retiraron los botones de salto entre escenas, la barra lateral y los enlaces de escenas del menú. El menú conserva las páginas del sitio.
- `npm run verify` completó lint, TypeScript, 16 pruebas unitarias y la compilación.
- La suite del navegador aprobó 27 de 28 pruebas. La prueba nueva contaba botones de un diálogo cerrado. Se corrigió para comprobar solo los visibles y pasó al repetirla individualmente. También pasó la prueba de reproducción completa sin interacción.
- La comprobación de rueda se ajustó para llegar mediante el teclado y pasó en la corrida completa. No se modificaron los materiales ni las vistas de respaldo en este cambio de interfaz.

# Validación de las etapas del rostro

- Se revisaron capturas del retrato, la anatomía, las cavidades, el polvo y la desaparición en `docs/captures/v13`.
- La prueba del navegador mantiene pulsado el retrato, verifica el avance y comprueba su reconstrucción al soltar.
- `npm run verify` y las 29 pruebas de `npm run test:e2e` finalizaron correctamente. La prueba de navegación usa una respuesta local de cotización para evitar depender del servicio externo.
- Los encuadres en reposo conservan la composición anterior. Las vistas fijas siguen mostrando el retrato sin animación.

# Validación del cráneo y la navegación lateral

- Se generaron las mallas anatómicas locales en dos resoluciones. La prueba del navegador comprobó la secuencia mantenida, el polvo y la reconstrucción al soltar.
- La navegación numerada se comprobó en ambos sentidos, con escenas intermedias, mezcla entre escenas y movimiento de llegada.
- `npm run verify` completó lint, TypeScript, 16 pruebas unitarias y la compilación. Las 30 pruebas E2E pasaron sobre la compilación final.
- Las capturas están en `docs/captures/v14`. Queda pendiente una revisión en GPU y pantallas físicas.

# Revisión de la secuencia del rostro

- La pulsación sostenida fragmenta primero el mármol, revela músculos y tendones y después el cráneo. El hueso termina en polvo.
- Se verificó la pulsación sobre el rostro y el botón, incluida la reconstrucción al soltar. Las capturas están en `docs/captures/v15`.
- `npm run verify` y las 31 pruebas de `npm run test:e2e` pasaron.

