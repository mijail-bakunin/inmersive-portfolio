# Estado del proyecto y próximos pasos

## Base conservada

El prototipo conserva sus cinco espacios principales y suma la apertura Impossible Geometry como primera parada: son seis destinos numerados del 00 al 05 sobre un Canvas persistente. También conserva interfaz HTML, navegación directa, sonido opcional, contenido de muestra y alternativa sin WebGL. Las figuras, los paneles, los materiales y el entorno se generan en el navegador. El paquete incluye capturas para comparar iteraciones.

## Segunda iteración

| Etapa | Trabajo integrado | Cómo comprobarlo |
| --- | --- | --- |
| 1. Referencias | Se volvió a observar el desplazamiento de Fojcik, el giro del retrato, las tarjetas curvas y el acercamiento al espacio industrial. | Comparar el ritmo de los cuatro cruces con las capturas locales. |
| 2. Cámara | Cada escena tiene posiciones de entrada, reposo y salida y una breve toma de llegada. | Probar gestos pequeños, avance rápido, cambio de sentido, End e Inicio. |
| 3. Imagen | Se añadió revelado de luminancia, grano, retícula, geometría de líneas y efectos de partículas por objeto. | Revisar la esfera, los párpados, el contorno de los paneles, el núcleo y los marcos del portal. |
| 4. Obras | La tarjeta elegida se expande a pantalla completa sobre el mismo Canvas. Un diálogo gestiona texto, navegación, tacto y foco. | Abrir cada obra desde su panel y su título. Cambiar el índice y volver a una posición parcial de scroll. |
| 5. Alternativa | Las cinco escenas y tres obras tienen una captura horizontal y otra vertical. | Cargar /?static y forzar pérdida de contexto desde una obra activa. |
| 6. Verificación | Se extendieron las pruebas de cámara, navegación, accesibilidad, imágenes y recursos. | Ejecutar los comandos de QUALITY_CHECKLIST.md y documentar resultados reales en VALIDATION.md. |

## Tercera iteración

| Cambio | Comprobación |
| --- | --- |
| Retrato aportado por el usuario, con disolución local por hover y bandas CRT multicolor | Mover el puntero por el rostro, salir para reconstruirlo y mantener pulsado para dispersar toda la imagen. |
| Línea de montaje con 32 brazos y una toma que atraviesa la nave | Entrar y salir con scroll lento. Comprobar la continuidad del eje de la cinta y la llegada al reactor. |
| Cursor, partículas y malla en los cinco espacios | Acercar y alejar el puntero. Probar táctil y movimiento reducido. |
| Flechas rápidas y cambios de dirección | Encadenar dos pulsaciones y luego invertir el desplazamiento. Comprobar la posición después de girar la pantalla. |
| Inglés, español y temas claro y oscuro | Recargar y navegar desde el menú, la barra lateral, la galería y el contacto. Comprobar las alternativas en `/?static`. |
| Partitura de sintetizadores | Activar y pausar desde el icono de barras; el selector de volumen aparece mientras el audio está activo. |
| Pruebas, documentación y respaldo | Comparar con `docs/captures/v3` y comprobar las 32 vistas en `public/stills`. |

## Siguiente trabajo útil

1. Cuando el usuario entregue datos comprobados, remplazar la identidad, las tres obras de demostración y los enlaces en src/config/site.ts. Actualizar algoritmos, textos, pruebas y carteles en el mismo cambio.
2. Probar el rendimiento con GPU física, pantalla táctil, ratón y trackpad. Medir tiempos de fotograma al entrar por primera vez en la galería y la fábrica, antes de ajustar densidades o resolución.
3. Revisar los tamaños de texto ampliados, las preferencias de movimiento, el lector de pantalla y el sonido en iOS y Android. Registrar hardware, navegador y ajustes en el informe de validación.

Mantener separados los resultados automatizados y la evaluación visual. Una compilación correcta por sí sola no valida el ritmo de cámara.
