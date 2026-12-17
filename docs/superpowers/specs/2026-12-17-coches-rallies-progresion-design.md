# EasyRally: 12 coches inspirados en el WRC, rallies por país y progresión

Fecha: 2026-12-17 · Estado: borrador para aprobar

## Por qué

EasyRally se va a vender en Steam (de pago) y a publicar gratis en móvil. Ahora tiene 6 coches y
12 tramos (uno por país), y todo está abierto desde el principio. Para que valga lo que cuesta y
dé motivos para seguir jugando hace falta más contenido y una progresión: los coches y los rallies se
desbloquean jugando. En móvil, además, se podrá pagar para desbloquearlos antes.

## Objetivos

- 12 coches con el aire de los grandes del WRC de cada época, sin copiar ninguno.
- Los tramos se organizan por rally (país), con 3 tramos por rally: unos 16 rallies y 48 tramos.
- Progresión: los rallies y los coches se abren jugando, en orden de calendario y de época.
- Modelo de negocio A:
  - Steam: de pago y sin compras dentro; todo se desbloquea jugando.
  - Móvil: gratis; cada coche o rally se desbloquea jugando o comprándolo.
  - Demo web: gratis, sin compras.
- No perder los récords, tiempos online ni progreso que ya tienen los jugadores.

## No objetivos (por ahora)

- Conectar el cobro real (Google Play Billing, App Store, Steam). Solo se deja preparado el hueco
  (ver «Compras»). Se conectará cuando existan las cuentas de desarrollador.
- Logros de Steam y partidas en la nube.
- Nuevas superficies o física nueva.

## Antiobjetivos (sería un fracaso aunque funcione)

- Que un coche sea reconocible como réplica de un modelo real concreto, o que aparezcan marcas,
  logotipos, nombres de modelos reales o decoraciones de patrocinadores famosos (Martini,
  555, Marlboro, Castrol…). Esto vale también para textos de tienda y marketing.
- Que en Steam haya cualquier pago dentro del juego.
- Que un jugador actual pierda récords o deje de poder usar un coche con el que ya tiene tiempos.
- Que la progresión obligue a repetir mucho: un jugador medio debe abrir un coche nuevo cada
  rally o dos.

## Restricciones

- Juego en un único `index.html` con three.js r128, sin build. Los coches se modelan por código
  (`STY` y detalles por coche en `buildCar`). Los tramos se generan a partir de parámetros
  deterministas en `routes.js`.
- `routes.js` lo comparten el juego y el servidor (`server/worker.js`). El servidor valida el tramo
  por su `id`, y el coche por su `id` y su velocidad punta (`cars` en `worker.js`). Los coches y
  tramos nuevos deben añadirse en los dos sitios, y hay que desplegarlos juntos.
- Los `id` actuales de los coches (`chispa, trueno, clasico, furia, halcon, pulga`) y de los tramos
  (`fin, mon, …`) no cambian, porque los récords locales, las clasificaciones online, los fantasmas
  y los enlaces de reto dependen de ellos.
- El reto diario se genera a partir de los tramos base (`NBD=6` primeros). Debe seguir siendo igual
  para todos los jugadores el mismo día. Si cambia cómo se elige el tramo base, cambiará el tramo
  del día en curso: hacerlo a partir del día siguiente o aceptarlo.
- La demo web (`window.ER_DEMO`) limita el contenido con `stOK/carOK`. Hay que adaptarla a rallies.

## Enfoques considerados

1. **Ampliar la lista plana de tramos y añadir un campo `rally`** (elegido). Se mantiene `STAGES`
   como lista y cada tramo indica su país. Los 12 actuales pasan a ser el tramo 1 de su rally. Es
   el cambio menos invasivo: el servidor, los récords y los fantasmas siguen funcionando por `id`.
2. **Estructura nueva `RALLIES[{país, tramos[]}]`.** Es más limpia, pero obliga a reescribir el
   validador, las clasificaciones y todos los sitios que recorren `STAGES`. Descartado por riesgo.
3. **Variantes generadas al vuelo (semilla + índice) sin declararlas.** Daría tramos «infinitos»,
   pero rompe las clasificaciones estables por tramo y los récords. Descartado.

Para los coches:
1. **Nuevos estilos de carrocería paramétricos más detalles por coche** (elegido). Es lo que ya
   hace el juego.
2. **Modelos 3D externos (glTF).** Más detalle, pero cambia el estilo «juguete de madera», añade
   dependencias y licencias. Descartado.

Para cobrar en móvil: la opción A del usuario, aprobada en la conversación.

## Diseño

### Rallies y tramos

- Cada tramo lleva `rally:'<código país>'` y un número de tramo dentro del rally (1–3).
- Los 12 países actuales conservan su paisaje. Sus tramos 2 y 3 reutilizan el entorno del tramo 1
  con otra semilla, otra longitud y parámetros de trazado algo distintos. Por ejemplo, un tramo
  corto y técnico y otro largo y rápido.
- Hay 4 países nuevos con paisaje propio: México (tierra, montaña seca, cactus), Japón (asfalto
  entre bosques), Estonia (grava rápida con saltos) y Cataluña (asfalto). Las banderas se añaden en
  `vendor/flags` desde la misma fuente que las actuales.
- Calendario: el orden de los rallies en la carrera y en el menú.
  - Propuesta, ajustable: Montecarlo, Suecia, México, Croacia o Cataluña, Portugal, Cerdeña, Kenia,
    Estonia, Finlandia, Grecia, Gales, Argentina, Noruega, Córcega, Japón, Australia.
  - El constructor puede reordenarlo para que la dificultad suba de forma razonable, pero los tres
    primeros deben ser los de la demo (Finlandia, Montecarlo y Suecia) en algún orden.
- Menú de Tramos: primero el rally (bandera y nombre del país, con estrellas conseguidas sobre las
  posibles) y después sus 3 tramos.
- Clasificaciones, fantasmas y retos siguen funcionando por tramo.
- `id` de los tramos:
  - El tramo 1 de cada rally tiene un `id` de 3 letras: los actuales (`fin`, `mon`…) y los países
    nuevos (`mex`, `jpn`, `est`, `cat`).
  - Los tramos 2 y 3 llevan el país y el número: `fin2`, `fin3`… Una vez publicados, no se cambian.
- Liga mensual: el servidor solo cuenta los `id` de 3 letras (`length(stage)=3` en `worker.js`), así
  que la liga pasa a ser «un tramo por rally» (16 tramos) sin tocar la consulta. Hay que cambiar los
  textos «12 tramos» y «x/12» de `boards.js` por el número real de rallies. Si se despliega a mitad
  de mes, la tabla de ese mes mezcla 12 y 16 tramos; se acepta (o se despliega a primeros de mes).

### Coches (12)

Se mantienen los `id` y estadísticas de los 6 actuales, ajustando carrocería y nombre donde haga
falta. Los 6 nuevos necesitan entrada en `CARS`, `difficulty`, `teamColors`, en el sonido de motor
y en `cars` del servidor (velocidad punta).

| id | Nombre | Época / tipo | Tracción | Carrocería | Aire de |
|---|---|---|---|---|---|
| chispa | Chispa | utilitario moderno | delantera | hatch | rally pequeño actual |
| pulga | Pulga | kit car años 90 | delantera | hatch | kit car de 2 litros |
| clasico | Clásico | años 70, motor central | trasera | **cuña corta (nueva)** | cuña italiana de los 70 |
| lince | Lince | años 70, berlina cuadrada | trasera | **berlina (nueva)** | berlina británica de los 70 |
| bisonte | Bisonte | años 80, cupé cuadrado | 4x4 | coupe adaptado | cupé alemán 4x4 de los 80 |
| furia | Furia | Grupo B | 4x4 | wedge | compacto Grupo B |
| ciclon | Ciclón | finales de los 80 | 4x4 | **compacto cuadrado (nuevo)** | compacto italiano con pasos anchos |
| halcon | Halcón | años 90, cupé | 4x4 | coupe | cupé japonés 4x4 |
| cometa | Cometa | años 90, berlina | 4x4 | berlina | berlina japonesa con toma en el capó |
| relampago | Relámpago | años 90, berlina | 4x4 | berlina | berlina «evolución» con alerón enorme |
| granizo | Granizo | WRC años 2000 | 4x4 | hatch | compacto WRC de los 2000 |
| trueno | Trueno | actual | 4x4 | hatch con mucha aerodinámica | compacto actual |

Reglas de diseño de cada coche:
- Proporciones, número de puertas, techo, pasos de rueda, tomas de aire y alerón de su época.
- Nada de calandras ni faros con la forma característica de una marca.
- Decoraciones del juego (`LIV`), sin patrones de patrocinadores reales.
- Nombres comprobados contra modelos reales.
- Si el constructor ve que un nombre de la tabla coincide con un coche real, lo cambia por otro y
  lo anota.

### Progresión (juego completo, sin demo)

- Al empezar están abiertos 3 coches (Chispa, Trueno y Clásico, los mismos que en la demo) y el
  primer rally del calendario.
- **Rallies:**
  - Terminar los 3 tramos de un rally en Carrera abre el siguiente.
  - Las medallas dan estrellas: 3 por tramo y 9 por rally.
  - La licencia (Local, Regional, Nacional, Internacional, Élite) sube con los rallies terminados.
- **Coches:** se abren a medida que avanzas en el calendario de Carrera, uno por rally terminado,
  en orden aproximado de dificultad y potencia (no estrictamente por época). Los 9 que faltan se abren
  al terminar los 9 primeros rallies. Las estadísticas de los 6 coches actuales no se tocan (los
  récords y la validación del servidor dependen de ellas). Furia (Grupo B, el más rápido) se abre el
  último, como premio. El orden exacto lo ajusta el constructor.
- **Campeonatos:** pasan a ser temporadas de rallies completos (por ejemplo 4 temporadas de 4
  rallies, con el mismo coche). Una temporada se abre cuando todos sus rallies están abiertos en
  Carrera.
- **Elección libre:** en Tramos y Garaje se ven todos los rallies y coches. Los cerrados salen con
  un candado y el texto de cómo se abren (por ejemplo «Termina el rally de Kenia»), igual que en la
  demo.
- **Jugadores actuales.** El juego completo aún no está publicado; solo el autor y quizá algunos
  amigos tienen progreso en la versión completa. Basta con una migración sencilla:
  - Conservan abiertos los coches con los que tengan algún récord y los rallies cuyo tramo 1 hayan
    terminado.
  - Su progreso actual de Carrera (12 tramos) se traslada como «tramo 1 terminado» de cada rally,
    con sus estrellas.
  - La clave nueva de progreso se versiona (por ejemplo `easyrally.tour2`), con migración desde
    `easyrally.tour1`.

### Compras (solo móvil, preparado pero sin cobrar)

- Capa `PLAT.buy(id)` y `PLAT.owned(id)` en la capa de plataforma existente (`window.ERNative`).
  En web y escritorio no existe y no se muestra nada.
- En móvil, junto al candado de un coche o rally cerrado aparece «Desbloquear · precio», además del
  «Pack completo».
- El estado de las compras lo da la tienda. El juego lo guarda en local para funcionar sin conexión,
  pero no lo considera definitivo hasta que la tienda lo confirme.
- Lo comprado se guarda aparte de lo conseguido jugando (`unlocks.played` y `unlocks.bought`), y
  «abierto» es la unión de los dos.
  - Un rally comprado se puede jugar en Tramos libres, en Campeonatos y en Carrera.
  - La progresión de Carrera (licencia, estrellas y coches que se abren por rallies terminados)
    solo cuenta los rallies terminados de verdad, sea cual sea su sitio en el calendario.
  - Una temporada de campeonato se abre cuando todos sus rallies están abiertos, por cualquier vía.
  - Un coche comprado queda abierto en todo el juego.
- Mientras no haya integración real (Capacitor + plugin de compras), `PLAT.buy` no existe y no se
  muestra ningún botón de compra. No hay modo de pruebas visible para el usuario.

### Demo web

- Rallies de Finlandia, Montecarlo y Suecia (sus 3 tramos), reto diario y los 3 coches iniciales.
- El resto se ve con candado y «Próximamente en Steam», como ahora.

## Decidido por el usuario

- Lista de 12 coches con esos nombres e inspiraciones, sin infringir copyright.
- Más tramos, organizados por país.
- Desbloqueo jugando o pagando. Modelo A: de pago en Steam y gratis en móvil.

## Decisiones mías (se pueden corregir)

- 3 tramos por rally y los 4 países nuevos citados.
- Orden de calendario y de desbloqueo de coches.
- 3 coches iniciales iguales a los de la demo.
- Temporadas de campeonato de 4 rallies.
- Clásico pasa a ser la cuña de motor central. Lince toma el papel de berlina de los 70.

## Decisiones tomadas tras la revisión (mías, se pueden corregir)

- Formato de `id` de tramos y liga mensual de un tramo por rally.
- Estadísticas actuales intactas. Orden de coches por dificultad y potencia, con Furia al final.
- Compras separadas del progreso, con las reglas de arriba.
- Migración sencilla. Un jugador que solo tenga el tramo 1 de cada rally no recibe coches nuevos
  hasta terminar rallies completos.

## Lo que queda al constructor

- Parámetros de trazado de cada tramo nuevo y equilibrio de longitudes (entre 3 y 6 km).
- Estadísticas, dificultad y sonido de los coches nuevos, coherentes con su época y tracción.
- Detalle visual de cada carrocería, siguiendo las reglas de diseño.
- Textos de los candados y del menú de rallies.
- Orden de las tandas de trabajo. Sugerencia: rallies y menú, luego coches, luego progresión y
  migración, luego la capa de compras.
