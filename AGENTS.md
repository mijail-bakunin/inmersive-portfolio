# Instrucciones del proyecto — Portfolio 3D inmersivo

## Estado de partida

La aplicación está implementada. El usuario pidió conservar la base y enriquecerla en iteraciones. Mantené los cinco espacios originales y la identidad Strata. En The Human Element, al pasar el puntero solo se separa una zona localizada del retrato; sus partículas y glitches combinan cian, violeta, rojo, azul y verde. La interfaz mantiene visible el menú de escenas en la cabecera y el rail lateral como acceso directo, sin texto de estado redundante y sin perder el acceso al audio, la galería ni los diálogos. Conservá también la iteración anterior de materiales finos y chispas sutiles naranja/rojo en The Machine. Leé primero `docs/CODEX_FIRST_TASK.md`.

## Decisiones vigentes de la tercera versión

- Arranque en inglés y modo oscuro. Mantener español, el selector de idiomas dinámico y los dos modos. Cada idioma se registra exclusivamente en `src/config/site.ts`. Centralizar también textos de ayuda, accesibilidad, mensajes y metadatos.
- Mantener la paleta original para el modo oscuro. En el claro, conservar el mármol, el metal y la atmósfera en plata, marfil y grafito, con controles oscuros. Ambos modos disponen de sus propias vistas sin WebGL.
- The Human Element usa la imagen de referencia aportada por el usuario como textura real del rostro; no volver a la anatomía facial procedural. El hover desarma localmente la imagen en partículas y activa franjas cromáticas tipo CRT; el wireframe aparece solo dentro de esa zona. El gesto sostenido sigue descomponiendo y reconstruyendo toda la imagen.
- La cámara de la fábrica atraviesa dos filas de brazos articulados instanciados y llega al reactor. Preservar la profundidad de ese recorrido.
- Los saltos de teclado duran 480 ms y admiten cambios de dirección. El scroll mantiene el ritmo cinematográfico. Respetar las teclas nativas de selectores, campos de entrada y diálogos.
- La música se activa con un gesto explícito. La partitura y los sintetizadores Web Audio son originales, con un pulso industrial bajo el ambiente.
- El botón de audio y la barra de volumen permanecen visibles sin rótulos. La barra usa el valor inicial configurable de site.volume; el audio sigue apagado hasta la acción explícita.
- No exponer el archivo de fuentes en el despliegue público.

## Antes de modificar
1. Inspeccioná el repositorio, su estructura, scripts, dependencias y versiones.
2. Leé todos los documentos de `docs/`.
3. Detectá si ya existe una aplicación y preservá su configuración útil.
4. No reemplaces archivos de configuración ni dependencias sin justificarlo.
5. Si falta información esencial, registrá el supuesto y continuá con una solución configurable; preguntá solo si no es posible avanzar con seguridad.

## Dirección artística obligatoria
- Identidad: híbrida, entre arte digital, brutalismo, tecnología y experimentación.
- Estética: monumental, oscura, escultórica, industrial, surrealista y cinematográfica.
- Paleta:
  - Carbón: `#111214`
  - Gris industrial: `#292B2E`
  - Blanco cálido: `#EAE7DF`
  - Naranja eléctrico en controles y acentos de marca `#FF642D`
  - Plata y luz blanca para las partículas y la malla
- Tipografías: Space Grotesk para títulos, Inter para texto e IBM Plex Mono para etiquetas técnicas. Si no están disponibles localmente, incorporarlas de forma razonable y documentar la estrategia de carga.
- Materiales: hormigón oscuro rugoso, piedra negra, metal cepillado, vidrio ahumado, superficies mate y emisiones controladas.
- Conservar el contraste escultórico, el grano y la trama de barrido. El shader final transforma la luz interna en luminancia. Concentrar la distorsión en el borde entre escenas.
- Sonido ambiental opcional, siempre activado por decisión explícita del usuario.
- Mantener visible el botón de menú de escenas en la cabecera, que abre el listado completo, y el rail lateral para saltos directos. Los controles esenciales conservan sus nombres accesibles aunque se muestren como iconos o barras sin rótulos.
- Marca y nombre del estudio provisionales y centralizados en configuración.

## Las cinco escenas
1. **The Entrance:** arquitectura brutalista monumental, columnas, muros, plataformas, bloques suspendidos, suelo oscuro y reflejos; avance de cámara y partículas ambientales.
2. **The Human Element:** retrato escultórico refinado basado en la imagen aportada por el usuario. La imagen es la fuente visual del rostro; la profundidad 2.5D, el wireframe, los glitches y las partículas se procesan en la aplicación. Debe girar, dispersarse y reconstruirse sin dejar rectángulos de fondo visibles.
3. **Selected Works:** galería espacial con paneles flotantes, vidrio ahumado y proyectos seleccionables. Los proyectos de muestra deben estar identificados como demostraciones/conceptos; nunca inventar clientes ni resultados.
4. **The Machine:** fábrica industrial surrealista con mecanismo central, brazos robóticos, cintas, engranajes, pistones, tuberías y cinco áreas: Engineering, Experience, Intelligence, Automation y Research.
5. **The Exit:** corredor oscuro y portal de luz blanca, suelo reflectante, partículas discretas y llamadas a la acción de contacto.

## Arquitectura y tecnología
- Respetá el stack existente. Si se parte de cero, preferí Next.js, React, TypeScript, Three.js, React Three Fiber y Drei, comprobando compatibilidad de versiones antes de instalar.
- Un único Canvas persistente para toda la experiencia; no crear un Canvas por escena.
- Separar UI DOM y mundo 3D, coordinados mediante estado y controladores.
- GSAP/ScrollTrigger para secuencias y transiciones; Lenis solo si aporta valor y se integra correctamente con el scroll.
- Zustand u otro estado ligero para escena activa, progreso, audio e interacciones.
- GLSL/ShaderMaterial para efectos que justifiquen su coste.
- Centralizar configuración, contenido, enlaces, paleta y parámetros ajustables.
- No sumar librerías por moda. Justificar cada dependencia.

## Recursos visuales
El entorno, las escenas y sus efectos se construyen programáticamente. La única excepción es el retrato proporcionado por el usuario en `public/images/luminous-echoe-medium-shot.webp`, usado como fuente visual de The Human Element. No descargar ni incorporar otros modelos 3D, fotografías, videos, escenas prefabricadas o fondos de stock.
La tipografía y los iconos de interfaz sí pueden utilizar recursos de librerías apropiadas. Mantener una estrategia de licencias y atribución clara.

## Calidad de implementación
- Componentes y módulos pequeños, reutilizables y tipados.
- No introducir `any` salvo justificación documentada.
- No crear objetos, arrays o vectores innecesariamente en cada frame.
- Reutilizar geometrías, materiales y buffers.
- Liberar recursos y listeners cuando corresponda.
- Evitar renders React innecesarios desde `useFrame`.
- Mantener los efectos de postprocesamiento selectivos por escena.
- Implementar fallback si WebGL no está disponible.
- Respetar `prefers-reduced-motion`.
- Mantener navegación accesible por teclado y controles táctiles.
- No ocultar errores de consola ni silenciar excepciones para aparentar estabilidad.

## Rendimiento
Implementar calidad adaptable: DPR, partículas, sombras, luces y postprocesamiento deben ajustarse según dispositivo/capacidad. Mantener una experiencia 3D simplificada en móviles en lugar de eliminarla automáticamente.
Usar instancing para elementos repetidos, controlar draw calls, evitar transparencias excesivas y medir antes de optimizar a ciegas.

## Flujo de trabajo para nuevas iteraciones

1. Revisá el encuadre que vas a modificar en movimiento y en reposo. Conservá la relación entre poses y escenas de `src/experience/transition.ts`.
2. Ajustá los cambios sobre la implementación actual. Un desplazamiento corto debe permitir explorar el plano. El asentamiento automático solo completa la unión entre espacios. Conservá el gesto inverso y el modo de movimiento reducido.
3. En la galería, mantené las tres tarjetas, su raycasting y sus botones HTML. Verificá el despliegue de la propia malla, la ficha específica, las flechas, el gesto horizontal, Escape y la devolución del foco y del scroll.
4. Corré `npm run verify` y luego `npm run test:e2e`. La segunda orden inicia la compilación local en 3193. Para una instancia concreta usá APP_URL. No uses una vista de una entrega anterior para validar la nueva.
5. Regenerá las 32 vistas de respaldo si cambiás el aspecto de un fotograma en reposo. Actualizá las capturas pertinentes y documentá resultados y límites en `docs/VALIDATION.md`.

No afirmar que algo está probado si no se ejecutó. No afirmar que una herramienta o skill está instalada sin verificarlo. Si una capacidad no está disponible, explicarlo y proponer una alternativa.

## Criterios de aceptación
- La aplicación se instala, ejecuta y compila con instrucciones reproducibles.
- Hay un único Canvas persistente y cinco escenas diferenciadas.
- El recorrido por scroll y las transiciones funcionan.
- El rostro es claramente humano y tiene comportamiento de dispersión/reconstrucción.
- La galería permite recorrer las obras a pantalla completa y regresar a la posición de origen con teclado, ratón y tacto.
- La fábrica tiene movimiento coordinado.
- El portal contiene enlaces de contacto configurables.
- La experiencia responde a escritorio y móvil.
- Audio desactivado por defecto.
- No hay errores críticos de TypeScript, build o consola conocidos.
- Se documentan limitaciones visuales y técnicas pendientes.

## Excepción de recursos para Geometría imposible

El usuario autorizó recursos visuales adicionales para la ciudad. Se admiten texturas y proyecciones derivadas de las referencias que aportó, almacenadas en `public/images/city`. Documentá la procedencia de cualquier recurso nuevo. Las restricciones anteriores siguen vigentes para las demás escenas.

