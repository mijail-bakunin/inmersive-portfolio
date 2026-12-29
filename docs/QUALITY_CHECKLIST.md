# Batería de pruebas y aceptación

## Secuencia reproducible

Usá Node 24 y npm 11. Para probar una copia limpia ejecutá estos comandos desde la carpeta del proyecto.

```sh
npm ci
npm run verify
npm run test:e2e
```

La verificación encadena ESLint, TypeScript, pruebas de Node y compilación de producción. Playwright inicia un servidor aislado en 127.0.0.1 por el puerto 3193. Si Chromium no está instalado, usá `npx playwright install chromium` o definí CHROMIUM_PATH. Si definís APP_URL, Playwright se conecta a esa URL sin arrancar otro servidor. Comprobá que corresponda al código a validar.

## Cobertura automatizada

| Archivo | Casos | Condiciones de aceptación |
| --- | --- | --- |
| tests/transition.test.mjs | 7 | Reposo en las seis paradas, cuatro cruces reversibles, fin exacto del plano automático, desplazamiento interno, gesto corto y asentamiento, continuidad de pose en tres formatos, límites y movimiento reducido. |
| tests/catalog.test.mjs | 3 | Estructura completa de cada idioma, profundidad de la nave en dos formatos y partitura cíclica de 16 compases. |
| tests/cinema.spec.ts | 7 | Nueve fotogramas contrastados y diferenciados, rueda breve, expansión a pantalla completa con bloqueo de scroll y foco restaurado, swipe horizontal con espacio para controles, preferencia de movimiento y pérdida del contexto durante una ficha abierta. |
| tests/journey.spec.ts | 5 | Recorrido WebGL con dispersión y retorno medidos, audio e interacción, tacto con las tres obras, inicio sin WebGL, reglas de axe en cada parada y estabilidad de recursos en diez vueltas. |
| tests/options.spec.ts | 5 | Persistencia y traducciones, teclado en menos de un segundo y cambios de dirección, reacción al puntero en las cinco escenas, señal de audio bajo demanda y contraste y encuadre en español claro. |
| tests/pages.spec.ts | 6 | Menú de escenas y páginas, contenido y alt de páginas placeholder, móvil sin overflow, idioma, tema claro, contacto, hash directo, títulos de tablero y palabras animadas en escenas/copy sin cajas. |

Para repetir una parte se puede usar `npm run test:e2e -- tests/cinema.spec.ts`. Las pruebas escriben evidencia en test-results y capturas adicionales ante fallos. La prueba de imagen reduce cada muestra a 64 × 40 píxeles, comprueba contraste, diferencia entre vistas sucesivas y distancia entre canales. El objetivo es detectar cuadros vacíos, congelados o coloreados por error. La composición artística se revisa aparte.

## Revisión visual manual

- [ ] Recorrer las escenas en ambos sentidos. Confirmar que los títulos se retiren con la cámara, el borde conserve la curvatura y el cambio de sentido no deje un fotograma negro.
- [ ] Detenerse antes del primer cruce. Confirmar que la cámara permanezca cerca del orbe y las partículas rodeen la superficie.
- [ ] Probar la respuesta de la malla y el cursor sobre la esfera, la cara, un panel, el reactor y el portal. Alejar el ratón entre cada punto.
- [ ] Recorrer la nave hacia delante y hacia atrás, observando las articulaciones, la cinta y la distancia hasta el núcleo.
- [ ] Pulsar dos veces la flecha abajo y luego arriba. Verificar que los campos y selectores con foco sigan respondiendo al teclado.
- [ ] Alternar idioma y tema. Revisar el título de la pestaña, los textos y la posición actual. Recargar para comprobar persistencia. Repetir en /?static.
- [ ] Pasar el puntero por rostro y pelo. Comprobar que solo la zona cercana pierde fragmentos, que el wireframe queda localizado y que aparecen partículas y bandas CRT en los cinco colores. Alejar el puntero y verificar la reconstrucción; usar el botón «+» para dispersar toda la imagen.
- [ ] Abrir cada obra desde su panel. Recorrer los extremos de la lista. Cerrar con «×» y con Escape. Comprobar el origen del foco y la posición de scroll.
- [ ] Probar los mismos pasos en orientación vertical y apaisada. Verificar que los botones no oculten el arte ni el texto.
- [ ] Activar `prefers-reduced-motion` desde el sistema. Comprobar que se detienen las tomas y que las transiciones pasan directamente al encuadre estable.
- [ ] Confirmar que la calidad se ajusta automáticamente y que la aplicación conserva un único Canvas en modo WebGL.
- [ ] Revisar que el retrato local responda sin errores de shader, que el recorte no deje un plano rectangular y que la reconstrucción conserve la silueta.
- [ ] Activar y pausar el sintetizador con el icono de barras. Confirmar que no arranque antes de la acción y ajustar el volumen con el control visible durante la reproducción.
- [ ] Abrir el menú de escenas desde la cabecera, saltar a otra sección y cerrar con Escape.
- [ ] Comprobar el borrador de contacto y que los canales sin configurar permanezcan ocultos.
- [ ] Revisar el mismo flujo con lector de pantalla y hardware móvil real. Registrar los resultados en VALIDATION.md.
