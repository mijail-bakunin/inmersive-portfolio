# Punto de partida para la próxima iteración

La aplicación ya funciona en local. El encargo vigente es evolucionar esta base y conservar las cinco escenas. The Human Element usa el retrato aportado por el usuario: el hover mueve partículas muestreadas de la imagen como un fluido afectado por el cursor, sin formar aros; una zona pequeña revela wireframe y glitches CRT en cian, violeta, rojo, azul y verde. El clic añade un impulso breve y mantener el botón «+» dispersa la imagen completa. Evitar manchas cromáticas fuera del retrato. La cabecera conserva el selector de idioma, tema, audio con volumen y el menú de escenas; la barra lateral también navega. Mantener iconos compactos sin rótulos repetidos, los cierres de diálogos y la navegación de la galería. También se conserva la fábrica refinada con chispas pequeñas naranja/rojo y los cambios manuales existentes.

## Antes de tocar una escena

1. Leé AGENTS.md, README.md, ART_DIRECTION.md y VALIDATION.md. Verificá los scripts del package.json y las versiones del lockfile.
2. Arrancá el proyecto desde su carpeta con Node 24 y npm 11. Ejecutá `npm ci` si faltan dependencias. Usá `npm run dev` para iterar.
3. Registrá el estado inicial de la escena que vas a cambiar. Compará el reposo, los dos sentidos de scroll y el movimiento reducido. Revisá las capturas locales de docs/captures y los estados de prueba del README.
4. Delimitá el cambio solicitado. Conservá las cinco composiciones, el Canvas persistente, el sistema de cámara, los nombres de navegación y las tres obras de muestra salvo indicaciones nuevas. No reinicies el proyecto ni instales otro motor de animación.

## Qué pidió el usuario

El scroll dirige el recorrido. Al llegar, un breve movimiento de cámara termina de componer cada plano. La imagen tiene grano, luminancia casi monocroma, partículas ligadas a la forma y líneas que revelan volumen. La interfaz conserva el acento naranja de Strata. Las tarjetas flotantes se despliegan a pantalla completa. Al salir debe conservarse la posición exacta del recorrido y el foco debe regresar al control de origen.

Las flechas arriba y abajo completan cada tramo en 480 ms. Mantené la respuesta del cursor sobre la esfera, el busto, las obras, el reactor y el portal. El control de sonido inicia el ambiente y la composición de sintetizadores. Una primera visita abre en inglés y modo oscuro. El modo claro combina marfil, grafito y plata. Los textos en inglés y español y el registro de nuevos idiomas están en `src/config/site.ts`.

La referencia de ritmo es https://www.fojcikdominik.com/. Observá el paso vertical curvo, el giro del retrato y el acercamiento a la maquinaria. El retrato aportado está empacado localmente; los demás objetos, sonidos y obras de Strata se generan en el proyecto.

## Al cerrar un cambio

- Ejecutá `npm run verify` y `npm run test:e2e`. Anotá fallos y evidencia en VALIDATION.md.
- Si cambió la composición o el shader, regenerá las vistas con `npm run posters` apuntando a la compilación correcta mediante APP_URL. Comprobá los ocho encuadres en ambas orientaciones y temas, 32 archivos en total.
- Si cambia el contenido, comprobá el detalle, el lector de pantalla y la versión sin WebGL. Mantené la marca provisional y la etiqueta Concept mientras no haya material confirmado.
- No publiques el proyecto ni incluyas fuentes descargables en una compilación destinada al público sin indicación del usuario.
