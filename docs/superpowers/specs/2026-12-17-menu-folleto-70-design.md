# Menú «folleto de los 70» — diseño

Fecha: 2026-12-17 · Estado: borrador para aprobar

## Intención

Juanjo quiere rediseñar el menú de EasyRally. No le convencen las líneas afiladas del estilo actual, que tiene:

- paneles con esquinas cortadas en diagonal (`clip-path`);
- rótulos y botones inclinados (`skewX`);
- franjas rojas y amarillas cruzando en diagonal sobre un fondo azul noche;
- una textura de rayas finas;
- la letra de carreras en cursiva.

Lo que quiere que transmita el menú, en sus palabras: **comodidad, claridad, retro, suave, amable**.

Además, el menú actual choca con el juego, que es low-poly, suave y luminoso. El menú nuevo tiene que parecer parte del mismo mundo.

## Objetivos

- Que todos los menús y diálogos del juego tengan un solo estilo: el «folleto de los 70» (elegido por Juanjo entre tres direcciones).
- Que todo se lea bien de un vistazo:
  - contraste de texto de al menos 4,5:1, y de 3:1 en textos grandes y botones;
  - jerarquía clara, con un botón principal evidente.
- Que siga siendo cómodo en móvil (horizontal) y con mando, sin perder nada de lo que funciona hoy: navegación con mando y teclado, foco visible, tamaños táctiles.
- Que detrás de los menús haya un **póster ilustrado de los 70** que cambie de colores según el rally elegido (elegido por Juanjo entre tres fondos).

## Lo que no se hace

- No cambia la interfaz de la carrera: tiempo, notas del copiloto, barra de progreso, velocímetro y controles táctiles se quedan como están. Ya son redondeados y claros. Propuesta mía, aceptada por Juanjo.
  - La única excepción es el aviso emergente de logros y bloqueos (ver «Avisos emergentes»).
- No cambia qué hay en cada menú ni cómo se navega: mismos botones, mismas pantallas, mismos textos. Es un cambio de aspecto, no de estructura.
- No se dibuja el paisaje 3D detrás de los menús. Esa opción se descartó porque gasta batería en móvil y es laboriosa.
- No se añaden ilustraciones distintas para cada país (monumentos, banderas en el póster…). Puede venir más adelante.

## Lo que haría que fracasara aunque funcione

- Que quede algún resto del estilo afilado: una esquina cortada, un botón inclinado, una franja en diagonal o la letra en cursiva en algún diálogo olvidado.
- Que el foco del mando o del teclado deje de verse, o se vea peor que ahora.
- Que el fondo distraiga o compita con los botones. El póster es decorado: suave, con poco contraste interno y nada que se mueva rápido.
- Que en móvil se pierda rendimiento en los menús.
- Que aparezca alguna marca, logo o nombre real (regla del proyecto).

## Restricciones

- **Archivo:**
  - Todo vive en `index.html`: CSS en el `<style>` de las líneas 20–471, HTML del menú desde la línea 512 y lógica en el script principal.
  - `boards.js` pinta parte de las clasificaciones: si genera HTML con clases propias, también hay que cubrirlas.
- **Sin conexión:** las letras van en `vendor/`. Fredoka ya está ahí (`vendor/fredoka-latin.woff2`, pesos 300–700).
- **Variantes del juego:** el mismo `index.html` sirve el juego completo, la demo web (`window.ER_DEMO`), Electron (Steam) y el artifact. El estilo no depende de la plataforma.
- **Móvil:** solo en horizontal. La pantalla de «gira el móvil» (`#rotate`) existe y también se rediseña.
- **Mando y teclado:**
  - `setF()` pone la clase `.gpf` en el elemento enfocado. Hoy se pinta con un contorno amarillo de 4 px (`.gpf, button:focus-visible`, línea 135) y con reglas propias en `#menu`.
  - `setList()` solo reconstruye listas cuando cambia su HTML, para no perder el foco.
  - Nada de esto debe romperse.
- **Movimiento reducido:** `still = matchMedia('(prefers-reduced-motion: reduce)')`. Con él activo, el póster no se mueve.
- **Tests:** `node --test tests/*.test.cjs` (27 hoy) tiene que seguir pasando. `tests/texts.test.cjs` vigila textos del menú: no se cambian textos.

## Enfoques considerados

### Dirección de estilo

Se enseñaron tres maquetas del menú principal:

| Dirección | Cómo es | Por qué |
|---|---|---|
| **A · Folleto de los 70 (elegida)** | Papel crema, naranja tostado, mostaza y verde azulado. Tres franjas rectas como firma. Botones en forma de píldora. | Es la más cálida y nostálgica, y la que mejor junta retro con suave y amable. |
| B · Juguete pastel | Tarjetas blancas y colores pastel. | Es la más ligera, pero lo retro se queda corto. |
| C · Consola de los 90 | Morado oscuro y botones gruesos con contorno, como teclas. | Es lo más «videojuego retro», pero menos suave y ligero. |

### Fondo detrás de los menús

| Fondo | Cómo es | Por qué |
|---|---|---|
| 1 · El rally elegido en 3D | El tramo seleccionado, desenfocado y con la cámara moviéndose. | Es lo más vivo, pero el juego tendría que dibujar en 3D también en los menús (gasta batería en móvil) y cargar cada tramo al elegirlo. Es lo más laborioso y frágil. |
| **2 · Póster ilustrado de los 70 (elegido)** | Dibujo plano: sol a rayas, colinas por capas, carretera, pinos y las tres franjas. | Remata el aire de folleto, no gasta casi nada y se ve nítido en cualquier pantalla. El mundo 3D ya se ve en el garaje y al correr. |
| 3 · Papel liso con grano | Crema con grano suave y las tres franjas. | Es lo más tranquilo, pero no dice nada de rally y puede quedar soso. |

Las maquetas aprobadas están en `.superpowers/brainstorm/35595-1797529151/content/`: `estilo-menu.html`, `a-pantallas.html` y `fondo.html`. Esa carpeta es local y no va a git.

## Lo decidido

Lo que eligió Juanjo va marcado **(Juanjo)**. Lo que propuse yo y él aceptó va marcado *(propuesta aceptada)*. Las demás son mis decisiones y van marcadas *(mía)*.

### Paleta

Base de las maquetas *(mía)*:

| Uso | Color |
|---|---|
| Panel (papel) | `#f7eedc` |
| Tarjeta o botón secundario | `#fffaf0` con borde `#ead9b8` |
| Píldora suave (chips, selectores) | `#f0dfbd` |
| Tinta principal | `#4a3426` |
| Tinta secundaria | `#6b4a30` |
| Texto tenue | `#7a5e46` (no más claro: contraste) |
| Acento principal (botón Jugar/Correr) | `#c9541f`, sombra `#8f3a14`, texto `#fffaf2` |
| Mostaza | `#eaa93c` |
| Verde azulado (reto diario, secundarios fuertes) | `#24726c`, sombra `#174e4a` |
| Medallas | oro `#e8b23a`, plata `#c9c3b8`, bronce `#c98a5a` |
| Etiquetas de dificultad | Novato `#cfe6e3`/`#1d5c57`, Medio `#f5ddb0`/`#7a4d0e`, Experto `#f3cdbd`/`#8a3416` |
| Bloqueado | fondo `#efe3cb`, texto `#7d6853` |

Las etiquetas de dificultad llevan fondo claro y texto oscuro.

El constructor puede ajustar tonos si un contraste no llega, sin salirse de esta familia.

### Letra

Fredoka en todos los menús y diálogos, pesos 400–700 *(propuesta aceptada)*:

- Desaparecen Racing Sans One (cursiva de carreras) y Chakra Petch (técnica).
- Nada en cursiva ni inclinado.
- Solo las etiquetas pequeñas («TRAMO», «RALLY · 16 PAÍSES») van en mayúsculas con espaciado.

Si tras el cambio Racing y Chakra no se usan en ningún sitio, se borran de `vendor/` con su licencia (`RACING-CHAKRA-OFL.txt`), y se revisa que el empaquetado no las espere *(mía)*.

### Formas

- **Paneles:** esquinas redondeadas (≈20–24 px) y sombra doble, una «pisada» sólida debajo (`0 4px 0` tono arena) más una sombra difusa suave.
- **Tarjetas y botones de rejilla:** esquinas de ≈12–16 px.
- **Botón principal y botones de acción:** píldora (`border-radius: 999px`) con su sombra sólida debajo. Al pulsar baja 2–3 px.
- **Pestañas** (Volver · Tramos · Garaje): interruptor de píldora; la activa es una píldora clara en relieve.
- **Prohibido** en menús: `clip-path` poligonal, `skewX`, degradados en diagonal tipo franja, la textura de rayas y los bordes superiores amarillos gruesos.

### Firma

Tres franjas rectas y redondeadas (naranja, mostaza, verde azulado):

- bajo el título «EasyRally»;
- bajo «Pausa»;
- en la parte de abajo del póster.

**(Juanjo)**, que eligió la dirección A con ellas.

### Selección y foco

- **Seleccionado** (tramo, coche, opción activa): aro naranja alrededor (borde `#c9541f` más un halo claro).
- **Foco de mando o teclado** (`.gpf`, `:focus-visible`):
  - tiene que verse más que la selección: aro naranja grueso, de 3–4 px, más un ligero levantamiento;
  - sustituye al contorno amarillo actual;
  - se comprueba en todas las pantallas *(mía)*.

### Pantallas que cambian

Todas las de `#menu` y los diálogos *(propuesta aceptada)*:

- inicio (`#home`) y mejores tiempos (`#hiscore`);
- tramos y garaje (`#pick`, `#stList`, `#carList`, `.showroom`);
- carrera, campeonatos y temporadas (`#series`, `#events`);
- clasificaciones y amigos (`#boards`, `#friendsPanel`, filtros);
- ajustes (`#cfg` y sus secciones), logros y la guía;
- resultado al acabar un tramo (`#res`);
- pausa;
- diálogo del primer piloto o apodo (`#firstPilot`);
- aviso de girar el móvil (`#rotate`) *(mía)*;
- los avisos de compra del móvil, si aparecen;
- cualquier otro `<dialog>` o tarjeta que use hoy el estilo del menú.

### Inicio

- El título «EasyRally» va en letra Fredoka con las tres franjas debajo, sin la foto de cabecera (`og.jpg` en `.hero`).
- Así salía en la maqueta aprobada *(propuesta aceptada)*.

### Garaje

- El escaparate del coche (`.showroom`) pasa de azul noche a crema o arena. Ese fondo lo pone el JS (`studio.background`, `0x15283d`), no solo el CSS.
- La plataforma giratoria es geometría 3D: su material pasa a un tono arena, y el aro amarillo a mostaza *(mía)*.

### Lo que se ve detrás, según de dónde vengas

Regla *(mía)*: lo que se ve detrás depende de dónde se abre la pantalla.

- **Desde el menú principal:** detrás va el póster.
- **Desde la carrera:** detrás va la carrera, oscurecida con un velo cálido.
  - Esto incluye la pausa, el resultado y lo que se abre desde ellos: Ajustes y Logros desde la pausa, Clasificaciones desde el resultado.
  - Así, ir de Pausa a Ajustes y volver no salta de la carrera al póster y vuelta.

Hoy `#menu` tiene un fondo opaco y la carrera no se ve detrás de la pausa. Enseñarla es trabajo nuevo, y la maqueta aprobada de la pausa la enseña. Hay que resolver dos cosas:

- Con la carrera en pausa nada vuelve a dibujarla. Tras cambiar el tamaño de la ventana o girar el móvil, hay que volver a dibujar un fotograma para que el fondo no se quede en blanco.
- Al acabar, `freeze(true)` deja la carrera en gris. El velo cálido sustituye a ese gris en el resultado. El congelado sigue haciendo lo mismo; solo cambia su aspecto.

### Pausa y resultado sobre la carrera

- Panel crema centrado.
- Detrás, la carrera con el velo cálido, no negro azulado *(mía)*.

### Avisos emergentes

- El aviso emergente `#achT` cambia en todo el juego, también cuando sale en carrera *(mía)*. Sirve para logros, bloqueos y compras fallidas.
- Pasa a ser una píldora crema con letra Fredoka, para que todos los avisos se parezcan.
- Es lo único de la carrera que cambia; tiempo, notas, progreso y velocímetro siguen igual.

### Póster de fondo

**(Juanjo)**:

- **Qué es:** un dibujo plano en SVG detrás de los menús que se abren desde el menú principal. Lo que se abre desde la carrera lleva la carrera detrás (ver «Lo que se ve detrás, según de dónde vengas»). Lleva:
  - cielo en degradado suave;
  - un sol grande con rayas horizontales de atardecer;
  - tres capas de colinas;
  - una carretera serpenteante hacia el horizonte;
  - pinos o elementos simples del paisaje;
  - las tres franjas en el borde inferior.
- **Variantes según el firme del rally elegido** *(mía, Juanjo pidió «según el rally»)*. Hay seis, una por firme de `routes.js`:

  | Firme | Rallies | Paisaje |
  |---|---|---|
  | grava | 3 | colinas verdes, carretera arena, pinos |
  | barro | 1 | verdes profundos, carretera marrón, cielo más nublado |
  | nieve | 2 | colinas blancas y azuladas, cielo pálido, pinos nevados |
  | arena | 3 | dunas ocre, sol más alto y blanco, sin pinos (o arbustos) |
  | asfalto | 4 | colinas verdes y olivo, carretera gris con línea central |
  | roja | 3 | tierra roja y teja, colinas secas |

  - Cambia al cambiar la selección de rally en el menú, con un fundido corto (≈400 ms).
  - Al arrancar usa el rally de la selección guardada.
  - Sigue a la selección guardada, no al tramo que va rotando solo en el panel de mejores tiempos *(mía)*.
- **Movimiento:** muy suave. Por ejemplo, nubes que se desplazan despacio o el sol que «respira» un poco. Nada con ritmo de animación de botón. Con movimiento reducido activado, quieto.
- **Coste:** solo CSS y SVG. El juego no dibuja el 3D mientras el menú está abierto (hoy ya es así, salvo el garaje). Mismo SVG con colores por variables o clases, en vez de seis dibujos distintos *(mía)*.
- **Encuadre:** cubre la pantalla entera a cualquier proporción (16:9, 19.5:9 de móvil, 4:3 de tableta), con el sol y la carretera visibles junto a los paneles sin quedar tapados del todo.

## Queda en manos del constructor

- El dibujo exacto del póster y los colores finos de cada variante, dentro de lo de arriba.
- Cómo organizar el CSS nuevo: variables CSS para la paleta, y si se borra el CSS viejo o se sustituye bloque a bloque.
- La transición entre variantes y los detalles de animación.
- Cómo comprobarlo. Como mínimo:
  - capturas de cada pantalla en escritorio (1280×720) y en móvil horizontal;
  - recorrido con teclado o mando viendo el foco en cada pantalla;
  - demo web y juego completo;
  - tests en verde.
- Si conviene un test barato que falle si vuelven `clip-path` poligonal, `skewX`, `Racing` o `Chakra` al CSS de menús.
