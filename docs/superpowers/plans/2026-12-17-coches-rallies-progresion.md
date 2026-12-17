# Coches WRC, rallies por país y progresión: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pasar de 12 tramos y 6 coches abiertos a 16 rallies de 3 tramos y 12 coches que se desbloquean jugando (o comprando, en móvil, cuando exista la tienda).

**Architecture:** Los tramos siguen en la lista plana `STAGES` de `routes.js`, compartida con el servidor. Cada tramo lleva un campo `rally`. Los 36 tramos nuevos se añaden **al final**, para no mover los índices existentes ni el reto diario (`NBD=6`). La lógica de progresión (calendario, desbloqueos, temporadas, licencia y migración) va en un módulo puro nuevo, `progress.js`, que se puede probar con Node. `index.html` solo pinta y llama a ese módulo. Los coches nuevos se modelan por código con tres estilos de carrocería nuevos en `STY`.

**Tech Stack:** HTML y JS sin build, three.js r128, Cloudflare Worker con Durable Object, tests con `node:assert` y `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-17-coches-rallies-progresion-design.md`

## Global Constraints

- **`id` que no cambian:**
  - coches: `chispa, trueno, clasico, furia, halcon, pulga`;
  - tramos: `fin, mon, sue, cer, ken, gal, por, cor, nor, arg, gre, aus`.
- **`id` de los tramos nuevos:**
  - tramo 1 de los países nuevos: `mex, jpn, est, cat` (3 letras);
  - tramos 2 y 3 de cada rally: `<id del tramo 1>2` y `<id del tramo 1>3` (`fin2`, `fin3`, `mex2`…).
- El orden de los 12 primeros elementos de `STAGES` no cambia. Los nuevos van detrás.
- `routes.js` es compartido: todo tramo nuevo debe generar trazado con `genPath` (no `null`).
- `server/worker.js` `cars` debe tener exactamente los mismos `id` que `CARS` y la misma velocidad punta (`v`).
- Ningún texto del juego ni de la tienda puede contener marcas ni modelos reales. Lista negra para el test: `Toyota, Corolla, Celica, Yaris, Mitsubishi, Lancer, Lancia, Delta, Stratos, Subaru, Impreza, Ford, Focus, Fiesta, Escort, Hyundai, i20, Peugeot, Citroën, Citroen, Audi, Quattro, Martini, Marlboro, 555, WRC, Castrol`.
- Nada de pagos en Steam, escritorio ni web. Los botones de compra solo existen si `window.ERNative.buy` existe.
- La demo (`window.ER_DEMO`) abre solo los rallies `fin, mon, sue` y los coches `chispa, trueno, clasico`.
- **Coches iniciales del juego completo:** `chispa, trueno, clasico`.
- **Orden de desbloqueo de coches,** uno por rally completado: `pulga, lince, halcon, bisonte, cometa, ciclon, granizo, relampago, furia`.
- **Calendario:** `fin, mon, sue, mex, por, cer, ken, est, gre, gal, cat, arg, nor, cor, jpn, aus`.
- **Temporadas de campeonato:**
  - T1 `fin mon sue mex`;
  - T2 `por cer ken est`;
  - T3 `gre gal cat arg`;
  - T4 `nor cor jpn aus`.
- **Licencia según rallies completados:** 0–2 Local, 3–5 Regional, 6–8 Nacional, 9–12 Internacional, 13 o más Élite.
- **Claves nuevas de `localStorage`:**
  - `easyrally.tour2`: progreso;
  - `easyrally.sel2`: selección por `id`;
  - `easyrally.champ.v2.<k>`: récords de temporada.
  - Las claves antiguas se leen solo para migrar y no se borran.

## Review Focus

1. **Un jugador antiguo con los 12 tramos actuales terminados.** Debe ver abiertos los 12 rallies (por herencia) y conservar todos sus récords y coches. Test en Task 3.
2. **Selección guardada `easyrally.sel` antigua con `st=12`** (que era el reto diario cuando `NB` era 12). No debe acabar en `fin2`, sino en el reto diario o en `fin`. Test en Task 5.
3. **Enlace de reto (`?reto=gal2&t=…`) a un tramo de un rally cerrado.** Se ignora el reto y se queda en un tramo abierto, igual que la demo. Comprobación en Task 5.
4. **Fantasma de las clasificaciones en un tramo o coche cerrado.** El tramo cerrado no se corre. Con un coche cerrado, corres con el tuyo. Comprobación en Task 5.
5. **Reto diario.** Debe dar exactamente el mismo tramo antes y después del cambio para cualquier fecha. Test en Task 1.

---

### Task 1: Red de seguridad (tests de base)

**Files:**
- Create: `tests/daily.test.cjs`, `tests/names.test.cjs`, `tests/fixtures/daily-before.json`
- Modify: ninguno

**Interfaces:**
- Produces: `node --test tests/` como comando de tests del proyecto, usado por todas las tareas.

- [ ] **Step 1:** Genera `tests/fixtures/daily-before.json` con el código **actual**. Para cada día de 2026-12-01 a 2027-12-31, guarda `{dkey, id, baseId, seed, len}` a partir de `RallyRoutes.daily(dkey)`. Lo hace un script de una sola vez; el fichero se commitea.
- [ ] **Step 2:** Escribe `tests/daily.test.cjs`: carga `routes.js` y comprueba que cada entrada del fixture coincide con `daily(dkey)` (`id`, `base.id`, `seed`, `len`).
- [ ] **Step 3:** Escribe `tests/names.test.cjs`: lee `index.html`, `routes.js`, `boards.js`, `progress.js` (si existe) y `manifest.webmanifest`, y falla si aparece alguna palabra de la lista negra como palabra completa. El test no distingue mayúsculas. Para `555` vale coincidencia exacta.
- [ ] **Step 4:** Ejecuta `node --test tests/`. Resultado esperado: PASS los dos tests.
  Si `names` falla con el código actual, anota la coincidencia: puede que haya que acotar el patrón, por ejemplo `Delta` dentro de otra palabra.
- [ ] **Step 5:** Commit `Tests de base: reto diario fijo y nombres sin marcas`.

### Task 2: Rallies en `routes.js` (36 tramos nuevos)

**Files:**
- Modify: `routes.js` (lista `STAGES` y `return`)
- Test: `tests/routes.test.cjs`

**Interfaces:**
- Produces:
  - Cada tramo tiene `rally:'<id del tramo 1>'` (por ejemplo `rally:'fin'` en `fin`, `fin2` y `fin3`) y `leg:1|2|3`.
  - `RallyRoutes.rallies`: array de `{id, name, stages:[ids]}`, en orden de definición.

- [ ] **Step 1: Test que falla** (`tests/routes.test.cjs`):
  - `stages.length===48`;
  - los `id` son únicos;
  - los 12 primeros `id` son los actuales en el mismo orden;
  - hay 16 rallies, cada uno con 3 tramos con `leg` 1, 2 y 3;
  - el tramo 1 tiene `id` de 3 letras y los otros `/^[a-z]{3}[23]$/`;
  - `genPath(st)` no es `null` para los 48;
  - `len` está entre 3000 y 6000 en los tramos nuevos.
- [ ] **Step 2:** `node --test tests/routes.test.cjs`. Resultado esperado: FAIL (`stages.length` 12).
- [ ] **Step 3: Tramos 2 y 3 de los 12 países actuales.** Cada uno se crea con un helper `variant(base, {id, leg, sub, seed, len, gen?})` que copia el entorno del tramo base. `name` sigue siendo el país y `sub` describe el tramo, por ejemplo «Tramo 2 · Corto y técnico». Regla de variedad:
  - tramo 2: `len` un 20–25 % menor, más curvas (`hp` y `sh` ×1,3);
  - tramo 3: `len` un 15–20 % mayor, más rectas (`str` ×1,25);
  - semillas distintas de las existentes.
- [ ] **Step 4: Tramo 1 de los 4 países nuevos.** Se definen con paisaje propio, usando solo campos que ya existen (`trees`, `deco`, `surf`, colores…):
  - `mex` «México», «Montaña seca», `surf:'roja'`, `trees:{cactus:.6,round:.4}`, `deco:'rocks'`;
  - `jpn` «Japón», «Bosque de montaña», `surf:'asfalto'`, `trees:{pine:.7,round:.3}`, `deco:'walls'`;
  - `est` «Estonia», «Grava y saltos», `surf:'grava'`, `trees:{pine:.5,birch:.5}`, `deco:'bales'`, crestas altas;
  - `cat` «Cataluña», «Asfalto y viñedos», `surf:'asfalto'`, `trees:{pine:.5,olive:.5}`, `deco:'walls'`.
  - `cactus` no existe todavía en el juego; se añade en Task 4. Sus tramos 2 y 3 salen con `variant`.
- [ ] **Step 5:** Añade `rally`, `leg` y `rallies` al `return` (`{stages, rallies, genPath, daily, day}`).
- [ ] **Step 6:** `node --test tests/`. Resultado esperado: PASS `routes`, `daily` (sin cambios) y `names`.
- [ ] **Step 7:** Commit `Rallies por país: 16 rallies de 3 tramos`.

### Task 3: Módulo de progresión `progress.js`

**Files:**
- Create: `progress.js`, `tests/progress.test.cjs`
- Modify: `packaging/web.cjs` (añadir `progress.js` a la lista que se copia), `packaging/verify.cjs` (añadirlo a `files`)

**Interfaces:**
- Consumes: `RallyRoutes.rallies` (Task 2).
- Produces: `globalThis.RallyProgress`, con:
  - `CALENDAR`, `START_CARS`, `CAR_ORDER`, `SEASONS` (constantes globales);
  - `empty() -> State` con `State={scores:{[stageId]:1..4}, bought:{cars:[],rallies:[]}, grand:{cars:[],rallies:[]}}`;
  - `rallyDone(state, rallyId) -> bool`: los 3 tramos tienen nota;
  - `doneCount(state) -> number`: rallies completados jugando, estén donde estén en el calendario;
  - `rallyOpen(state, rallyId, {demo}) -> bool`: primero del calendario, o anterior del calendario completado, o comprado, o heredado. En demo, solo `fin, mon, sue`;
  - `stageOpen(state, stageId, {demo}) -> bool`: su rally está abierto;
  - `carOpen(state, carId, {demo}) -> bool`: `START_CARS`, o `CAR_ORDER.indexOf(id) < doneCount`, o comprado, o heredado. En demo, solo `START_CARS`;
  - `seasonOpen(state, k) -> bool`: todos sus rallies abiertos;
  - `careerNext(state) -> stageId|null`: primer tramo sin nota del primer rally abierto sin completar, en orden de calendario y de `leg`;
  - `stars(state) -> number`, `licence(state) -> 'Local'|'Regional'|'Nacional'|'Internacional'|'Élite'`;
  - `hint(kind:'rally'|'car', id, names) -> string`, por ejemplo «Termina el rally de Kenia» o «Termina 4 rallies»;
  - `migrate(tour1:number[], recCarIds:string[]) -> State`: `tour1[i]` es la nota del tramo `i` en el orden antiguo (`fin, mon, sue, cer, ken, gal, por, cor, nor, arg, gre, aus`). Se pasa a `scores` y se rellena `grand.rallies` con los rallies cuyo tramo 1 tenía nota y `grand.cars` con `recCarIds`.

- [ ] **Step 1: Tests que fallan** (`tests/progress.test.cjs`), todos con `RallyRoutes` cargado:
  - **Estado vacío:**
    - `rallyOpen(empty(),'fin')` es true; `'mon'` es false;
    - `carOpen(empty(),'trueno')` es true; `'pulga'` es false.
  - **Al completar `fin`, `fin2` y `fin3`:**
    - se abre `mon`;
    - `doneCount` es 1;
    - se abre `pulga`, pero no `lince`.
  - **Demo:** `rallyOpen(s,'mex',{demo:true})` es false aunque `sue` esté completado; `carOpen(s,'pulga',{demo:true})` es false.
  - **Compras:** `bought.rallies=['aus']` abre `aus` pero no suma a `doneCount`; `bought.cars=['furia']` abre `furia`.
  - **`careerNext`:**
    - en el estado vacío es `'fin'`;
    - con `fin` hecho es `'fin2'`;
    - con todo el calendario completo es `null`.
  - **Licencia:** `licence` con 0, 3, 6, 9 y 13 rallies completados da `Local`, `Regional`, `Nacional`, `Internacional` y `Élite`.
  - **Temporadas:** `seasonOpen(empty(),0)` es false; con `fin`, `mon`, `sue` y `mex` abiertos (por herencia) es true.
  - **Migración (Review Focus 1):**
    - `migrate([4,3,2,2,2,2,2,2,2,2,2,2],['clasico'])` deja `scores.fin===4`;
    - en ese estado `rallyOpen` es true para los 12 países antiguos y false para `mex`;
    - `carOpen(…,'clasico')` es true;
    - `doneCount` es 0.
  - **Hint:** `hint('rally','ken',names)` es `'Termina el rally de Portugal'`, es decir, nombra el rally anterior en el calendario.
- [ ] **Step 2:** `node --test tests/progress.test.cjs`. Resultado esperado: FAIL (módulo no existe).
- [ ] **Step 3:** Implementa `progress.js` como IIFE que asigna `globalThis.RallyProgress`, igual que `routes.js`. Funciones puras, sin DOM ni `localStorage`.
- [ ] **Step 4:** Añade `progress.js` a `web.cjs` y `verify.cjs`.
- [ ] **Step 5:** `node --test tests/`. Resultado esperado: PASS todo.
- [ ] **Step 6:** Commit `Módulo de progresión: calendario, desbloqueos y migración`.

### Task 4: Paisajes y banderas de los países nuevos

**Files:**
- Create: `vendor/flags/mx.svg`, `vendor/flags/jp.svg`, `vendor/flags/ee.svg`, `vendor/flags/es-ct.svg` (dibujadas a mano, sin descargar)
- Modify: `index.html`: `countries` (≈línea 2296); árboles (≈línea 1410: añadir el tipo `cactus`)

**Interfaces:**
- Consumes: tramos `mex`, `jpn`, `est`, `cat` y variantes (Task 2).
- Produces: `countries[rallyId] -> [code, nombre]` también para los rallies nuevos. `flag(st)` funciona con cualquier tramo usando `st.rally||st.id`.

- [ ] **Step 1: Banderas** en SVG simples, con el mismo `viewBox` que las existentes:
  - México: tres franjas verticales y un emblema simplificado (círculo marrón);
  - Japón: círculo rojo sobre blanco;
  - Estonia: tres franjas horizontales;
  - Cataluña: cuatro barras rojas sobre amarillo.
- [ ] **Step 2:** Añade en `countries` los rallies nuevos: `mex:['mx','México'], jpn:['jp','Japón'], est:['ee','Estonia'], cat:['es-ct','Cataluña']`. Cambia `flag()` para que use `(st.base||st).rally||(st.base||st).id`.
- [ ] **Step 3:** Añade el árbol `cactus` en el generador de árboles. Es un tronco verde con 1–2 brazos de caja redondeada, del mismo estilo low-poly; sin sombra extra.
- [ ] **Step 4: Comprobación visual.**
  - Sirve `packaging/www` en local y carga cada tramo nuevo (`mex`, `jpn`, `est`, `cat` y un tramo 2 o 3 de un país antiguo).
  - Haz una captura de la salida de cada uno.
  - Resultado esperado: sin errores en consola; el paisaje y la bandera son los del país.
- [ ] **Step 5:** `node --test tests/`. Resultado esperado: PASS. Commit `Paisajes y banderas de México, Japón, Estonia y Cataluña`.

### Task 5: Menús y Carrera con rallies y progresión

**Files:**
- Modify: `index.html`, en concreto:
  - `<script src="progress.js">` tras `routes.js`;
  - selección guardada (≈783);
  - reto por enlace (≈800);
  - `stList` y `pickStage` (≈2300);
  - `carList`;
  - `series()` y `runTour`;
  - `SEASONS`, `champRec`, `startChamp`, `resumeCup`;
  - logros `trotamundos`, `garaje` y `pleno`;
  - `hsIds`;
  - carrera contra fantasma (≈2829).
  Se elimina `DEMO_ST/DEMO_CARS/stOK/carOK` en favor de `RallyProgress`.
- Modify: `boards.js` (texto de la liga: número de rallies a partir de los `id` de 3 letras de `stages`, en lugar del literal 12)

**Interfaces:**
- Consumes: `RallyProgress` (Task 3) y `RallyRoutes.rallies` (Task 2).
- Produces:
  - `PROG`, el estado en memoria, que se guarda en `easyrally.tour2`;
  - `stOK(i)` y `carOK(i)`, que se mantienen como envoltorios sobre `RallyProgress` (demo incluida), para tocar lo mínimo;
  - `lockText(kind,id)`: «Próximamente en Steam» en demo, o el `hint` en el juego completo.

- [ ] **Step 1: Test** `tests/sel.test.cjs`. Extrae de `index.html` la función nueva `readSel(raw, NBold)`, igual que hace `pace-test.cjs`. Debe cumplir:
  - `{st:12,car:1}` antiguo da `{stage:'daily', car:'trueno'}`;
  - `{st:3,car:0}` da `{stage:'cer', car:'chispa'}`;
  - el formato nuevo `{stage:'fin2', car:'pulga'}` se devuelve tal cual.
- [ ] **Step 2:** `node --test tests/sel.test.cjs`. Resultado esperado: FAIL.
- [ ] **Step 3: Arranque.**
  - Implementa `readSel` y guarda la selección por `id` en `easyrally.sel2`.
  - Carga `PROG`: `easyrally.tour2` o, si no existe, `RallyProgress.migrate(tour1, cochesConRécord)`.
  - Los coches con récord salen de los récords guardados, cuyo `car` es el nombre del coche.
  - Si el tramo o coche guardado está cerrado, cae en `fin` y `trueno`.
  - Si el reto por enlace es de un tramo cerrado, se ignora (Review Focus 3).
- [ ] **Step 4: Pantalla de Tramos.** Muestra primero la rejilla de rallies, en orden de calendario: bandera, país y estrellas «x/9». Al elegir uno salen sus 3 tramos, y hay un botón «‹ Rallies» para volver.
  - El reto diario sigue arriba.
  - Los rallies y tramos cerrados llevan candado con `lockText` y avisan con `demoMsg` (renómbralo a `lockMsg`).
- [ ] **Step 5: Garaje.** Los 12 coches; los cerrados con candado y `lockText('car',id)`.
- [ ] **Step 6: Carrera.**
  - `series('tour')` lista los rallies del calendario con sus tramos, el estado y las estrellas.
  - «Continuar» lleva a `careerNext`.
  - Al terminar un tramo en Carrera se guarda la nota en `PROG.scores`.
  - Si se completa un rally:
    - aparece el aviso «Rally de X completado»;
    - si se abre un coche, otro aviso con «Nuevo coche: Y»;
    - se abre el siguiente rally.
  - El botón «Siguiente» usa `careerNext`.
  - `$('rank')` muestra `licence · rallies completados/16` (en demo, `/3`).
- [ ] **Step 7: Campeonatos.**
  - Las 4 temporadas usan `RallyProgress.SEASONS`: 12 tramos con el mismo coche.
  - Récord de temporada en `easyrally.champ.v2.<k>`.
  - Las temporadas cerradas aparecen desactivadas, con el texto «Abre sus 4 rallies».
  - `resumeCup` acepta `se` de 0 a 3 y `times.length<12`.
- [ ] **Step 8: Resto.**
  - `hsIds` recorre solo los tramos abiertos.
  - Un fantasma en un tramo cerrado muestra el aviso y no arranca; con un coche cerrado, se corre con el coche actual (Review Focus 4).
  - El logro `trotamundos` pide todos los tramos 1; `garaje` pide los 12 coches.
  - En `boards.js`, el texto de la liga usa el número de rallies.
- [ ] **Step 9:** `node --test tests/`. Resultado esperado: PASS.
- [ ] **Step 10: Comprobación manual en navegador**, con el juego completo y con la demo (`packaging/www-demo`):
  - **Perfil nuevo:** solo `fin` abierto, coches iniciales y Campeonatos cerrado.
  - **Perfil antiguo** (en `localStorage`, `easyrally.tour1=[4,3,2,2,2,2,2,2,2,2,2,2]`): 12 rallies abiertos y `mex` cerrado.
  - **Completar un rally:** marca a mano en `PROG` los tramos `fin`, `fin2` y `fin3` y comprueba que se abren `mon` y `pulga`.
  - **Demo:** solo `fin`, `mon` y `sue`, con «Próximamente en Steam».
  - **Enlaces:** `?reto=gal2&t=9000` no abre `gal2` en un perfil nuevo.
- [ ] **Step 11:** Commit `Menú por rallies, Carrera por calendario y desbloqueos`.

### Task 6: Servidor y lista de coches

**Files:**
- Modify: `server/worker.js:4` (`cars`), `index.html` (`CARS`, `difficulty`, `teamColors`)
- Test: `tests/cars.test.cjs`

**Interfaces:**
- Produces: los 12 `id` de coche y sus velocidades punta, que usan Task 7 y el servidor.

| id | name | cls | drive | v | dificultad (0–3) |
|---|---|---|---|---|---|
| lince | Lince | Años 70 · berlina de propulsión | rwd | 46 | 2 |
| bisonte | Bisonte | Años 80 · cupé 4x4 turbo | awd | 51 | 2 |
| ciclon | Ciclón | Finales de los 80 · 4x4 de pasos anchos | awd | 52 | 2 |
| cometa | Cometa | Años 90 · berlina 4x4 | awd | 54 | 1 |
| relampago | Relámpago | Años 90 · berlina evolución | awd | 55 | 2 |
| granizo | Granizo | Años 2000 · compacto 4x4 | awd | 55 | 1 |

Los 6 actuales conservan sus valores. Para `acc`, `grip`, `turn`, `hb`, `snd`, `st`, `wr` y `sc`, el implementador elige valores coherentes con la tabla y entre los rangos de los coches actuales.

- [ ] **Step 1: Test.** Extrae `CARS` de `index.html` (de `const CARS=[` al `];`, evaluado con `new Function`) y `cars` de `worker.js` (con una expresión regular). Comprueba:
  - 12 coches con `id` únicos;
  - los mismos `id` y `v` en los dos sitios;
  - cada `id` tiene `difficulty` y `teamColors`;
  - la unión de `START_CARS` y `CAR_ORDER` es exactamente el conjunto de `id`.
- [ ] **Step 2:** FAIL. **Step 3:** Añade los 6 coches con `style` provisional (`hatch` o `coupe`) hasta Task 7. **Step 4:** PASS.
- [ ] **Step 5:** Commit `Seis coches nuevos en la lista y en el validador`.

### Task 7: Carrocerías inspiradas en épocas del rally

**Files:**
- Modify: `index.html`: `STY` (≈968) con estilos nuevos `sedan`, `box` y `stub`; y los detalles por coche en `buildCar`

**Interfaces:**
- Consumes: `CARS` (Task 6).
- Produces: `style` final de cada coche:

| Coche | Estilo | Cómo debe verse |
|---|---|---|
| chispa | `hatch` | Utilitario pequeño. |
| pulga | `hatch` | Kit car: más bajo y ancho, con faldones. |
| clasico | `stub` | Cuña corta de motor central: muy bajo, parabrisas envolvente muy inclinado, persiana sobre el motor, faros en el morro y alerón trasero sobre el techo. |
| lince | `sedan` | Berlina cuadrada de 4 puertas con faros redondos y faros auxiliares grandes. |
| bisonte | `box` (variante cupé) | Cupé cuadrado largo de los 80 con pasos de rueda en caja. |
| furia | `wedge` | Grupo B, como ahora. |
| ciclon | `box` (variante compacto) | Compacto cuadrado de 5 puertas con pasos de rueda muy anchos y abombados. |
| halcon | `coupe` | Cupé de techo inclinado de los 90, ajustado. |
| cometa | `sedan` | Berlina de 4 puertas de los 90 con toma de aire en el capó. |
| relampago | `sedan` | Berlina de 4 puertas, alerón trasero alto de dos pisos y paragolpes con grandes tomas. |
| granizo | `hatch` | Compacto de 5 puertas de los 2000 con alerón grande. |
| trueno | `hatch` | Compacto actual: alerón y difusor enormes, pasos de rueda con aberturas. |

Reglas: las de la spec. Nada de calandras ni faros con forma de una marca concreta. Se usan los materiales y decoraciones existentes (`M.body`, `M.stripe`, `M.acc`).

- [ ] **Step 1:** Añade a `STY` los estilos `sedan`, `box` y `stub`. Necesitan las mismas claves que los actuales (`w`, `wx`, `wz`, `plate`, `stA`, `stB`, `roofN`, `gh`, `cab`, `build`) y deben llamar a `h.common` y `h.flares`, igual que `hatch`.
- [ ] **Step 2:** Asigna el `style` final a cada coche y añade sus detalles propios en `buildCar`.
- [ ] **Step 3: Comprobación visual.**
  - Haz una captura del garaje de cada coche, con 2 de sus decoraciones, en vista de garaje y en vista de carrera.
  - Comprueba que la cámara de persecución, las ruedas, el escape (`exhL`) y la matrícula (`plate`) están bien colocados.
  - Resultado esperado: sin piezas flotando ni ruedas metidas en la carrocería; cada coche se distingue de los demás de un vistazo.
- [ ] **Step 4:** `node --test tests/`. Resultado esperado: PASS (incluido `names`). Commit `Carrocerías de berlina, compacto cuadrado y cuña corta`.

### Task 8: Hueco para compras en móvil

**Files:**
- Modify: `index.html`: `PLAT` (≈634) y los candados de rallies y coches (Task 5)

**Interfaces:**
- Consumes: `window.ERNative.buy(sku) -> Promise<boolean>`, `window.ERNative.owned() -> Promise<string[]>` (los dará el plugin de compras cuando exista).
- Produces: `PLAT.canBuy` (bool), `PLAT.buy(sku)`, `PLAT.owned()`. Los `sku` son `car.<id>`, `rally.<id>` y `pack.all`.

- [ ] **Step 1:** `PLAT.canBuy=!!NAT.buy`. Al arrancar, si `canBuy`, `PLAT.owned()` vuelca los `sku` comprados en `PROG.bought` y lo guarda. `pack.all` abre todos los coches y rallies.
- [ ] **Step 2:** Si `PLAT.canBuy`, junto al candado aparece el botón «Desbloquear», y en el garaje «Pack completo». Al pulsarlos se llama a `PLAT.buy` y, si devuelve true, se actualiza `PROG.bought` y se repinta. Si `canBuy` es false no se muestra nada.
- [ ] **Step 3: Comprobación.**
  - En el navegador, sin `ERNative`, no hay ningún botón de compra.
  - Con un `window.ERNative={buy:async()=>true,owned:async()=>['car.furia']}` puesto a mano en la consola antes de cargar, Furia sale abierta y el botón «Desbloquear» de otro coche lo abre.
  - Esto es solo una comprobación local; no se commitea ningún simulador.
- [ ] **Step 4:** Commit `Hueco para compras en móvil (sin tienda conectada)`.

### Task 9: Construir, verificar y preparar la subida

**Files:**
- Modify: ninguno (salvo correcciones)

- [ ] **Step 1:** `cd packaging && node web.cjs`. Comprueba que `www` y `www-demo` llevan `progress.js` y que solo la demo tiene `ER_DEMO`.
- [ ] **Step 2:** Pruebas del servidor:
  - Arranca `wrangler dev` en el puerto 8794 con una base de pruebas aislada y ejecuta `node server/test.cjs`. Resultado esperado: PASS.
  - Haz una prueba extra: `start` y `finish` en `fin2` con `granizo`. El servidor debe aceptar los dos.
- [ ] **Step 3:** `node --test tests/` y `node packaging/pace-test.cjs`. Resultado esperado: PASS.
- [ ] **Step 4:** Haz una partida completa de un tramo en la demo, en el navegador. La línea «Demo · …» debe salir en el resultado y no debe haber errores en consola.
- [ ] **Step 5:** Pide permiso al usuario para subir a Cloudflare, actualizar el artifact y hacer push. **No se sube sin su sí.** Recomendado: desplegar a primeros de mes por la liga mensual (Review Focus en la spec).
