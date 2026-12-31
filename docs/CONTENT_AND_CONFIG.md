# Contenido y configuración

## Identidad provisional

`src/config/site.ts` contiene la marca Strata, la lista de escenas, las páginas de muestra, las capacidades, las redes y el cierre de contacto. El símbolo se construye en `src/ui/SiteChrome.tsx` y `src/app/icon.svg`. Las fuentes tienen licencia local en `docs/licenses`.

El campo `site.portrait` centraliza la ruta al retrato proporcionado por el usuario. La imagen optimizada vive en `public/images/luminous-echoe-medium-shot.webp` y se carga localmente como textura de The Human Element. No depende de un servicio externo.

`site.faceLayers` apunta a `skin.webp`, `muscles.webp` y `bone.webp` en `public/images/face/`. Las tres imágenes de 1024 × 1536 son ediciones generadas con IA a partir de ese mismo retrato para esta escena. Conservan la proporción 2:3 y usan fondo negro para separar la silueta. Al cambiar una imagen, revisar sus puntos de referencia en `src/shaders/facialStages.ts`.

Las páginas About, Contact, Articles, Tools y Credits también centralizan su imagen, texto alternativo y subsecciones en los objetos `pages` de `src/config/site.ts`. Reutilizan los renders locales de `public/stills`; el contenido de cada sección está redactado como borrador para completar. Instrument Serif y Manrope se solicitan después de hidratar las páginas editoriales y no bloquean su primer render ni se descargan en la portada 3D. Si Google Fonts no está disponible, quedan los fallbacks serif y sans; Space Grotesk, Inter e IBM Plex Mono siguen cargándose localmente con Fontsource para la interfaz. Instrument Serif y Manrope usan SIL Open Font License 1.1 ([Instrument Serif](https://github.com/google/fonts/blob/main/ofl/instrumentserif/OFL.txt), [Manrope](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt)).

## Cómo sumar un idioma

El único archivo de contenido es `src/config/site.ts`. La clave `initialLocale` determina el idioma inicial. El catálogo tiene inglés y español, con inglés por defecto. El sitio recuerda la selección bajo `strata.locale` y `strata.theme`. El estado guardado se valida contra los códigos disponibles.

1. Duplicá el bloque de español en el mismo archivo. En un idioma nuevo, por ejemplo francés, declaralo como `const fr: typeof en = { … }`.
2. Traducí el nombre del idioma, los metadatos, los controles y los textos de cada escena y proyecto. Conservá las seis paradas (Impossible Geometry y los cinco espacios) y las tres fichas. `lines` contiene las líneas tipográficas de cada título. Conservá los campos compartidos de tecnología y año si corresponden.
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

Reemplazá `REPLACE_WITH_EMAIL` y las seis URLs `REPLACE_WITH_...` en `site.ts` por los datos confirmados. El formulario valida nombre, email, tipo de proyecto y mensaje y prepara un borrador en el cliente de correo. La aplicación carece de un servicio de envío y no puede confirmar que el visitante envió el mensaje. Los iconos sin URL permanecen visibles y atenuados, sin enlace.

Definí `NEXT_PUBLIC_SITE_URL` con el dominio público en el entorno de producción para generar canonical y completar las URLs absolutas de Open Graph y Twitter. La vista de ciudad local funciona como imagen social provisional.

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
