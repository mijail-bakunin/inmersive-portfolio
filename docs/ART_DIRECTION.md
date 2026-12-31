# Dirección de arte de Strata

## The Human Element — etapas de disolución

Al mantener pulsado el rostro, el control «+» o la tecla «+», el mármol se fragmenta y revela los músculos y los tendones con la paleta del mármol original. El cráneo queda a la vista hacia los dos segundos y termina de deshacerse en polvo a los 3,5 segundos. Al soltar, se recorre el camino inverso. El movimiento reducido conserva las etapas como imágenes fijas.

Las dos capas anatómicas son ediciones del retrato de mármol aportado por el usuario. Comparten el encuadre, la dirección de la mirada, la luz y el relieve. Las órbitas, la base de la nariz, la boca y el mentón sirven de referencia para ajustar su ubicación. El contorno cambia al perderse el pelo y los tejidos. La anatomía es una interpretación artística.

Los números del margen derecho recorren las escenas intermedias y sus transiciones. Al llegar al destino se completa su movimiento de cámara propio.

## El Laberinto

El pasaje de hormigón enlaza el descenso de la ciudad con The Entrance. La cámara sigue la planta en ambos sentidos y se inclina hacia el altar circular antes de recuperar el encuadre de entrada. Dos cabezas de minotauro esculpidas en bronce flanquean el altar. El marco de acceso conserva el mismo hormigón que el pasaje en ambas escenas.

En escritorio, una figura animada cae al agua y aparece en su reflejo. En móviles, un diálogo ofrece capturar un único fotograma local para animarlo sobre la superficie. El agua combina reflexión de escena y ondas concéntricas.

## Continuidad

Preservar el recorrido original de cinco espacios. Usar profundidad, escala y movimiento de cámara para conectar las escenas. La interfaz conserva Space Grotesk, Inter e IBM Plex Mono, texto cálido sobre carbón y acentos naranjas pequeños. El revelado de la imagen 3D desatura la iluminación interna y lleva los reflejos hacia el blanco plateado. Las zonas oscuras retienen una dominante fría muy tenue.

La referencia de ritmo en https://www.fojcikdominik.com/ muestra un retrato que gira bajo una trama, obras que avanzan en vertical sobre un plano curvo y un acercamiento a una línea industrial. Adaptamos ese ritmo al universo de Strata. Las tres obras siguen juntas en reposo. El rostro de The Human Element usa el retrato que aportó el usuario como textura local; su profundidad 2.5D, wireframe, glitch y disolución en partículas se generan con shaders y geometría de la aplicación. El resto del entorno se produce localmente.

## Luz e interacción

El modo oscuro sigue siendo el punto de partida. La alternativa clara utiliza superficies de marfil, reflejos de plata y texto de grafito. Se recalculan la apariencia del hormigón, el fondo, el suelo, el retrato y la impresión de las obras. La selección se mantiene al cambiar de escena. El blanco del portal debe seguir diferenciándose de los planos de hormigón.

Con un ratón, la circunferencia del cursor se dilata al entrar en una superficie activa. La esfera emite una nube orbital, una zona pequeña del retrato se desarma en partículas y recibe franjas de color CRT, la galería muestra líneas sobre la obra y el núcleo y el portal responden con partículas. En los dispositivos táctiles se usan los controles nativos. La reproducción se activa desde el icono de barras.

## Guion de cámara

| Escena | Plano al entrar | Gesto de scroll y efecto |
| --- | --- | --- |
| The Entrance | Un avance bajo entre escaleras, hormigón y luz rasante establece la relación de tamaño entre una persona y el orbe. | La cámara se acerca a la esfera. Las órbitas de puntos y la malla revelan su curvatura. |
| The Human Element | El retrato gira bajo una retícula fina, con tratamiento oscuro y destellos violetas puntuales. La rotación sigue la posición del puntero. | El hover desarma solo una zona alrededor del cursor: revela malla, separa partículas y muestra cortes CRT con franjas cian, violeta, rojo, azul y verde. Mantener pulsado dispersa toda la silueta y al soltarla la reconstruye. |
| Selected Works | Tres paneles suspendidos se acomodan con un pequeño desfase de profundidad. | Los paneles se inclinan y desplazan en arco. Los extremos ganan escala al entrar y salir. Una obra elegida ocupa la pantalla y conserva su animación. |
| The Machine | La mirada desciende hacia el eje de una cinta de montaje entre 32 brazos articulados de acero oscuro y metal cepillado. | La cámara recorre la nave en profundidad. Las líneas estructurales y luces de trabajo son finas y discretas; chispas breves de soldadura en naranja y rojo aparecen sobre la cinta. Las articulaciones convergen en el reactor. |
| The Exit | El encuadre pasa del eje del corredor a la composición asimétrica del cierre. | La perspectiva del portal se prolonga en marcos de luz. Las partículas se separan de sus bordes. La zona del mensaje queda limpia. |

## Criterios de revisión

- El visitante puede invertir el avance. La breve toma de llegada se atenúa al alejarse del centro de la escena.
- Cada transición conecta dos espacios vivos. La curvatura cambia de sentido y la distorsión más fuerte se concentra en la unión. Evitar parpadeos de pantalla completa y ruido que oculte el rostro.
- Conservar el contraste del texto y dejar visible la obra cuando se abre su ficha. En vertical los controles quedan por debajo de la descripción.
- Comprobar la lectura desde un teléfono y la reducción de movimiento del sistema. El recorrido debe ser comprensible también con imágenes fijas.

## Materiales de la ciudad

La introducción Geometría imposible combina arquitectura 3D, materiales derivados de las referencias aportadas y una vista distante compuesta. Las proyecciones de figuras se integran como planos holográficos con barrido y pequeñas interferencias. La cámara y los edificios permanecen en el espacio 3D.

Las imágenes suministradas para esta escena se usan únicamente en la ciudad. Se guardan versiones procesadas en `public/images/city`. Los originales permanecen fuera del proyecto. No se incorporaron fotogramas de la película ni marcas de terceros a los recursos de producción.

Para reconstruir los materiales se requieren los originales que compartió el usuario. Las herramientas aceptan rutas locales.

```sh
node scripts/prepare-city-materials.mjs <hormigón> <pavimento>
node scripts/prepare-city-projections.mjs <holograma> <grafitis> <horizonte>
```

Los mapas de color, normales y rugosidad se procesan con Sharp. Las formas y la señalética adicional se generan en el navegador. La imagen del horizonte solo amplía el fondo. Las estructuras cercanas, los ascensores, el tráfico y la lluvia se animan en 3D.


### Fachadas y superficies de la revisión actual

Las fachadas de las torres y los voladizos usan recortes rectificados de las referencias de ciudad aportadas por el usuario (`Gemini_Generated_Image_a17842cc60bfd7b7.jpeg` y `Gemini_Generated_Image_028d2962637d7a5c.jpeg`). Se generan mapas de color, normales, rugosidad y emisión. La estructura, las losas y los apoyos siguen siendo geometría 3D instanciada. Una parte de los volúmenes gira lentamente mientras otras torres cambian de altura.

Los relieves próximos proceden de `Gemini_Generated_Image_34994cb66e122360 (1).jpeg`. El pavimento usa la referencia completa `Gemini_Generated_Image_34994cb66e122360 (3).jpeg`, con bordes mezclados para reducir uniones visibles. Tres figuras de calle se recortaron de `Gemini_Generated_Image_a17842cc60bfd7b7 (2).jpeg` y se animan como planos orientados. Los mapas de la ciudad se guardan en `public/images/city`.

Para regenerar estos recursos con los originales locales se pueden ejecutar los siguientes comandos.

```sh
node scripts/prepare-city-facades.mjs <ciudad> <horizonte> <relieve>
node scripts/prepare-city-pavement.mjs <pavimento>
node scripts/prepare-city-people.mjs <calle>
```

Las figuras conservan la perspectiva de la imagen original y pueden verse planas desde ángulos laterales. Las fachadas usan superficies derivadas de las ilustraciones y geometría modelada. El resultado conserva una interpretación estilizada de la arquitectura de referencia.


## Integración de las referencias de ciudad

Los originales aportados se guardan en `public/textures/` con nombres descriptivos. El manifiesto `src/scene/assets.js` contiene las rutas, el espacio de color y la carga de cada recurso. Los mapas de detalle usan datos lineales. Las imágenes de color y emisión usan sRGB. La anisotropía toma el máximo admitido por el dispositivo.

| Recurso | Uso en la escena |
| --- | --- |
| `wet-concrete.jpeg` | Losas, columnas y superficies de hormigón con proyección espacial, normal y rugosidad. |
| `bauhaus-relief.jpeg` | Relieves de las paredes, frentes de voladizos y acceso al laberinto. |
| `oxidized-ducts.jpeg` | Revestimientos y conductos de servicio. |
| `wet-asphalt.jpeg` | Pavimento húmedo con mapas derivados, reflejos y ondas animadas de lluvia. |
| `street-graffiti.jpeg` | Pintura y carteles de calle con máscara de transparencia. |
| `neon-signs.jpeg` | Señales montadas sobre marcos, con mapas de emisión recortados. |
| `geisha.jpeg` | Proyecciones aditivas con máscara, barrido e interferencias. Una de ellas cruza el recorrido. |
| `hud.jpeg` | Diagramas de tránsito y anillos giratorios. |
| `city-scale.jpeg` | Horizonte atmosférico de referencia. |
| `aircraft-scale.jpeg` | Recortes de cargueros y vehículos en movimiento. |
| `street-scale.jpeg` | Tres siluetas humanas a escala de calle. |

Los mapas derivados se encuentran en `public/textures/derived/`. Para regenerarlos se ejecuta `node scripts/prepare-city-contract.mjs` desde la raíz. Las fachadas derivadas de las referencias anteriores se conservan en `public/images/city/` y se copian al conjunto de producción. La preparación de esas fachadas se documenta en la sección anterior.

La carga espera los recursos de la ciudad antes de mostrar el primer plano. Si una imagen falla, se registra su ruta en la consola y se utiliza una superficie temporal. La escena conserva el recorrido de 48 segundos y la navegación reversible.

El render usa iluminación fría, luces cálidas variables, niebla exponencial y tratamiento ACES. El brillo selectivo se calcula sobre una superficie de mayor rango cuando el dispositivo la admite. En otros dispositivos se conserva el render sin ese pase. Las figuras y aeronaves son recortes en planos y su perspectiva tiene límites. Los edificios, puentes y mecanismos mantienen su geometría tridimensional.

