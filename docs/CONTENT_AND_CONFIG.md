# Contenido y configuración

## Identidad provisional

`src/config/site.ts` contiene la marca Strata, la lista de escenas, las capacidades y el cierre de contacto. El símbolo se construye en `src/ui/Interface.tsx` y `src/app/icon.svg`. Las fuentes tienen licencia local en `docs/licenses`.

El campo `site.portrait` centraliza la ruta al retrato proporcionado por el usuario. La imagen optimizada vive en `public/images/luminous-echoe-medium-shot.webp` y se carga localmente como textura de The Human Element. No depende de un servicio externo.

## Cómo sumar un idioma

El único archivo de contenido es `src/config/site.ts`. La clave `initialLocale` determina el idioma inicial. El catálogo tiene inglés y español, con inglés por defecto. El sitio recuerda la selección bajo `strata.locale` y `strata.theme`. El estado guardado se valida contra los códigos disponibles.

1. Duplicá el bloque de español en el mismo archivo. En un idioma nuevo, por ejemplo francés, declaralo como `const fr: typeof en = { … }`.
2. Traducí el nombre del idioma, los metadatos, los controles y los textos de cada escena y proyecto. Conservá las posiciones de las cinco escenas y las tres fichas. `lines` contiene las líneas tipográficas de cada título. Conservá los campos compartidos de tecnología y año si corresponden.
3. Agregá la clave al registro. Para el ejemplo anterior quedaría `export const catalog = { en, es, fr } satisfies Record<string, typeof en>`. El tipo Locale, el desplegable y la validación de preferencias se derivan de ese registro.
4. Ejecutá `npm run typecheck` y `npm test`. La prueba del catálogo comprueba claves, estructura y cadenas vacías. Revisá manualmente el ajuste de títulos y la lectura de las fichas del nuevo idioma en pantallas angostas.

Las preferencias se cambian sin recargar la ruta ni reconstruir el Canvas. En ventanas privadas que bloqueen el almacenamiento siguen disponibles durante la visita. Los nombres comerciales y los enlaces se comparten entre idiomas.

## Proyectos de muestra

| Índice | Nombre | Obra procedural | Ficha |
| --- | --- | --- | --- |
| 0 | Digital Systems | 36 contornos de una superelipse en rotación | Identidad generativa |
| 1 | Artificial Intelligence | Esfera topográfica y haz de luz | Investigación interactiva |
| 2 | Interactive Experiences | 44 hebras que forman una cortina de luz | Instalación espacial |

Cada elemento de `projects` define name, type, text, tech y year. Su orden enlaza los paneles de Gallery.ts, los tres algoritmos de shaders/projects.ts, el diálogo de Projects.tsx y los carteles alternativos de public/stills. Si cambiás el orden, actualizá las cuatro partes. El diseño dispone tres proyectos por grupo. Mantené la etiqueta Concept hasta contar con material verificado. Evitá atribuir clientes, premios, testimonios o métricas a estas demostraciones.

## Contacto

Reemplazá REPLACE_WITH_EMAIL, REPLACE_WITH_LINKEDIN_URL, REPLACE_WITH_GITHUB_URL y REPLACE_WITH_INSTAGRAM_URL en site.ts por los datos confirmados. El diálogo ofrece un borrador local y permite copiarlo. El correo habilita un enlace al cliente de correo. Los canales sin configurar permanecen ocultos. La aplicación carece de servicio de envío.

## Parámetros ajustables

| Ruta | Alcance |
| --- | --- |
| src/config/quality.ts | DPR, densidades, resolución del reflejo, difusión, grano, curva y exposición |
| src/experience/transition.ts | Poses de cámara, duración de cada llegada y zona de cruce |
| src/experience/Renderer.ts | Fondos, luces, tiempos de expansión, selección espacial y límites adaptativos |
| src/geometry/trace.ts | Semillas, trayectorias de partículas y barridos de malla |
| src/shaders/post.ts | Revelado y curvatura de cada unión |
| src/app/globals.css | Paleta de interfaz, tipografías y distribución del diálogo |
| src/audio/ambience.ts | Síntesis y transición del ambiente. El volumen inicial está en site.ts; durante la reproducción se ajusta desde la interfaz. |
| src/audio/score.ts y music.ts | Composición de 16 compases, síntesis, pulsos y eco |
| src/geometry/assembly.ts | Brazos articulados, corredores y transporte industrial |

El enlace de descarga del código se habilita mediante NEXT_PUBLIC_SOURCE_ZIP solamente en la vista privada preparada para la entrega. Dejá esta variable sin definir para publicar una instalación normal.
