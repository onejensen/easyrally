# Menú «folleto de los 70» — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pasar todos los menús y diálogos de EasyRally al estilo «folleto de los 70» (crema, naranja, mostaza, verde azulado, Fredoka, formas redondeadas). Detrás va un póster ilustrado que cambia según el firme del rally elegido.

**Architecture:**
- La paleta va en variables CSS sobre `:root`, que usan todos los menús, los diálogos y el aviso `#achT`.
- El póster es un módulo puro nuevo, `poster.js` (`globalThis.RallyPoster`). Genera el SVG y las variables de color por firme. `index.html` lo monta dentro de `#menu` y lo actualiza desde `refreshMenu()`.
- Lo que se ve detrás de `#menu` lo decide `backdropFor(state,paused)`: póster desde el menú principal, carrera con velo cálido desde la carrera.
- Un test de estilo (`tests/menu-style.test.cjs`) va prohibiendo, pantalla a pantalla, los restos del estilo afilado.

**Tech Stack:**
- HTML/CSS/JS sin dependencias en `index.html`, con three.js r128 (`vendor/`).
- Tests con `node --test`.
- Empaquetado con `packaging/web.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-17-menu-folleto-70-design.md`

## Global Constraints

- **Paleta** (variables CSS en `:root`, nombres fijos):

  | Variable | Valor |
  |---|---|
  | `--paper` | `#f7eedc` |
  | `--tile` | `#fffaf0` |
  | `--edge` | `#ead9b8` |
  | `--pill` | `#f0dfbd` |
  | `--ink` | `#4a3426` |
  | `--ink2` | `#6b4a30` |
  | `--mute` | `#7a5e46` |
  | `--acc` | `#c9541f` |
  | `--accD` | `#8f3a14` |
  | `--onAcc` | `#fffaf2` |
  | `--mus` | `#eaa93c` |
  | `--teal` | `#24726c` |
  | `--tealD` | `#174e4a` |
  | `--gold` | `#e8b23a` |
  | `--silver` | `#c9c3b8` |
  | `--bronze` | `#c98a5a` |
  | `--novBg` / `--nov` | `#cfe6e3` / `#1d5c57` |
  | `--medBg` / `--med` | `#f5ddb0` / `#7a4d0e` |
  | `--expBg` / `--exp` | `#f3cdbd` / `#8a3416` |
  | `--lockBg` / `--lockInk` | `#efe3cb` / `#7d6853` |

  Si un par no llega al contraste exigido, se oscurece la tinta (lo permite la spec).
- **Contraste:** al menos 4,5:1 en todo texto. Al menos 3:1 en el texto de los botones de acento, que es grande y grueso.
- **Letra:** Fredoka (pesos 400–700) en todos los menús y diálogos. Prohibidos en el CSS: Racing, Chakra, `skewX`, `clip-path: polygon`, `repeating-linear-gradient` y `linear-gradient` en ángulos que no sean 0, 90 o 180 grados.
- **Formas:**
  - paneles con radio ≈20–24 px;
  - tarjetas con radio ≈12–16 px;
  - botones de acción en píldora (`999px`) con sombra sólida debajo (`0 4px 0` más oscura), que baja 2–3 px al pulsar.
- **Selección:** aro naranja (`var(--acc)`).
- **Foco** (`.gpf`, `:focus-visible`): aro naranja de 3–4 px, más visible que la selección, en todas las pantallas.
- **Firma:** tres franjas rectas redondeadas (`--acc`, `--mus`, `--teal`) bajo el título del inicio, bajo «Pausa» y abajo del póster.
- **La interfaz de la carrera no cambia:** `#note`, `#prog`, `#spd`, `#bal`, `#count`, `#toast`, `#pad`, `#btns` y `.mini` quedan igual. La única excepción es `#achT`.
- **No cambian** textos, botones ni estructura de navegación de los menús. `tests/texts.test.cjs` sigue en verde.
- Nada de marcas, logos ni nombres reales.
- **Móvil:** solo en horizontal. Los tamaños táctiles de los botones no bajan de lo actual.
- **Movimiento reducido:** con `prefers-reduced-motion: reduce`, el póster está quieto.
- **Empaquetado:** `packaging/web.cjs` y `packaging/verify.cjs` listan los archivos del juego. Un archivo nuevo va en las dos listas.
- **Al terminar cada tarea:**
  - `node --test tests/*.test.cjs` en verde;
  - `cd packaging && node web.cjs` sin errores;
  - `node packaging/pace-test.cjs` con salida 0 (en la última tarea).

## Review Focus

1. **Foco con mando o teclado en cada pantalla:** el aro naranja tiene que verse sobre crema y sobre naranja (el botón Jugar). Se comprueba recorriendo con flechas en la Tarea 7. La regla CSS se fija con test en la Tarea 2.
2. **Móvil en horizontal bajo (844×390 y 667×375):** los paneles caben o hacen scroll, nada queda tapado y los botones siguen siendo grandes. Capturas en la Tarea 7.
3. **Pausa → Ajustes → volver, y girar el móvil o cambiar el tamaño de la ventana en pausa:** la carrera sigue detrás, sin quedarse en blanco y sin que aparezca el póster. `backdropFor` lleva test en la Tarea 3. El redibujado en pausa se prueba a mano en la Tarea 6.
4. **Demo web y avisos de bloqueo o compra:** los bloqueados se leen y los avisos son píldoras crema. Contraste de `--lockInk` con test en la Tarea 2; comprobación en la demo en la Tarea 5.
5. **Reto diario o firme desconocido como selección:** el póster usa el firme del diario y, si no lo reconoce, el de grava. Test de reserva en la Tarea 1 y de enganche en la Tarea 3.

---

### Task 1: Módulo del póster (`poster.js`)

**Files:**
- Create: `poster.js`
- Test: `tests/poster.test.cjs`

**Interfaces:**
- Produces:
  - `globalThis.RallyPoster` con estos campos:
    - `SURFS`: `['grava','barro','nieve','arena','asfalto','roja']`
    - `KEYS`: `['sky1','sky2','sun1','sun2','h1','h2','h3','road','tree','cloud']`
    - `vars(surf: string) → {[cssVar: string]: '#rrggbb'}`, con claves `'--ps-'+key` para cada `KEYS`. Un firme desconocido devuelve lo mismo que `'grava'`.
    - `svg() → string`
    - `apply(el, surf) → void`: hace `el.style.setProperty(k, v)` con cada entrada de `vars(surf)` y `el.dataset.surf = firme normalizado` (desconocido pasa a `'grava'`).
  - El SVG solo lleva clases; el color lo pone el CSS de la Tarea 3. Clases:
    - `ps-sky` (cielo, con degradado `sky1`→`sky2`);
    - `ps-sun` y `ps-sun2` (sol exterior e interior);
    - cuatro `ps-band` (rayas de atardecer sobre el sol, color `sky2`);
    - `ps-h1`, `ps-h2` y `ps-h3` (colinas de fondo a frente);
    - `ps-road`;
    - al menos tres `ps-tree`;
    - al menos dos `ps-cloud`;
    - tres `ps-stripe`, con clases extra `s1`, `s2` y `s3`.
  - El degradado del cielo usa `<stop style="stop-color:var(--ps-sky1)">`.

- [ ] **Step 1: Escribir el test** `tests/poster.test.cjs`

```js
const test=require('node:test'),assert=require('node:assert/strict');
require('../routes.js');require('../poster.js');
const P=globalThis.RallyPoster,{stages}=globalThis.RallyRoutes;
const HEX=/^#[0-9a-f]{6}$/;
test('un póster por firme y todos los firmes del juego cubiertos',()=>{
 assert.deepEqual(P.SURFS,['grava','barro','nieve','arena','asfalto','roja']);
 for(const s of stages)assert.ok(P.SURFS.includes(s.surf),s.id+' usa '+s.surf)});
test('cada firme da todas las variables en hex',()=>{for(const s of P.SURFS){const v=P.vars(s);
 assert.deepEqual(Object.keys(v).sort(),P.KEYS.map(k=>'--ps-'+k).sort());for(const c of Object.values(v))assert.match(c,HEX)}});
test('firme desconocido usa la grava',()=>assert.deepEqual(P.vars('marte'),P.vars('grava')));
test('los seis paisajes son distintos',()=>assert.equal(new Set(P.SURFS.map(s=>P.vars(s)['--ps-h3']+P.vars(s)['--ps-road'])).size,6));
test('el SVG tiene sus capas y no lleva colores fijos',()=>{const s=P.svg(),n=c=>(s.match(new RegExp('class="[^"]*\\b'+c+'\\b','g'))||[]).length;
 assert.match(s,/viewBox="0 0 1600 900"/);assert.match(s,/preserveAspectRatio="xMidYMid slice"/);
 for(const c of ['ps-sky','ps-sun','ps-sun2','ps-h1','ps-h2','ps-h3','ps-road'])assert.equal(n(c),1,c);
 assert.equal(n('ps-band'),4);assert.ok(n('ps-tree')>=3);assert.ok(n('ps-cloud')>=2);assert.equal(n('ps-stripe'),3);
 assert.doesNotMatch(s,/fill="#/)});
test('apply pone las variables y el firme',()=>{const set={},el={style:{setProperty:(k,v)=>set[k]=v},dataset:{}};
 P.apply(el,'nieve');assert.deepEqual(set,P.vars('nieve'));assert.equal(el.dataset.surf,'nieve');
 P.apply(el,'xx');assert.equal(el.dataset.surf,'grava')});
```

- [ ] **Step 2: Ejecutarlo y ver que falla**

Run: `node --test tests/poster.test.cjs`
Expected: FAIL con `Cannot find module '../poster.js'`.

- [ ] **Step 3: Implementar `poster.js`**
  - Mismo patrón que `progress.js`: `globalThis.RallyPoster=(()=>{…return {SURFS,KEYS,vars,svg,apply}})();`
  - Las paletas siguen la spec:
    - grava: colinas verdes, carretera arena, pinos;
    - barro: verdes profundos, carretera marrón, cielo más gris;
    - nieve: colinas blancas y azuladas, cielo pálido;
    - arena: dunas ocre, sol más alto y claro;
    - asfalto: verde y olivo, carretera gris;
    - roja: tierra roja y teja.
  - Dibujo de referencia: `fondo.html` de la maqueta aprobada, tal como se describe en la spec.
    - sol en `cx=1180 cy=560`, radios 250 y 190;
    - cuatro rayas de 10, 15, 21 y 28 de alto;
    - tres colinas;
    - carretera serpenteante desde abajo al horizonte;
    - pinos en triángulo;
    - las tres franjas en `y=858`, `872` y `886`.

- [ ] **Step 4: Ejecutar el test y ver que pasa**

Run: `node --test tests/poster.test.cjs`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add poster.js tests/poster.test.cjs
git commit -m "Póster de los 70: dibujo y colores por firme"
```

### Task 2: Base del estilo, inicio y mejores tiempos

**Files:**
- Modify: `index.html`
  - CSS: `:root`, las reglas `#menu` (hay tres capas: base, segunda y «menús arcade») y las reglas de `#home`, `.hero`, `.hub`, `.bar`, `.launch`, `#menu .go`, `#today`, `#hiscore`, `#hs*`, `.hsStage`, `.hsTimer`, `.gpf` y `:focus-visible`.
  - HTML de `#home`: el título sin foto y con franjas.
- Test: `tests/menu-style.test.cjs`

**Interfaces:**
- Produces:
  - variables de la paleta en `:root` (Global Constraints);
  - componente `.stripes` (contenedor con tres `<b>` de alto ≈5 px, radio completo y colores `--acc`, `--mus`, `--teal`);
  - estilos base de panel (`#menu .card`), botón principal (`.go`), botón de rejilla y chip, pensados para reutilizarse en las Tareas 4–6;
  - helper de test `dirty(keys)` dentro de `tests/menu-style.test.cjs`, que amplían las tareas siguientes.

- [ ] **Step 1: Escribir el test** `tests/menu-style.test.cjs`

```js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),css=html.slice(html.indexOf('<style>')+7,html.indexOf('</style>'));
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>({sel:m[1].trim(),body:m[2]}));
const BAD=[[/clip-path\s*:\s*polygon/,'esquina cortada'],[/skewX/,'inclinado'],[/\b(Racing|Chakra)\b/,'letra vieja'],[/repeating-linear-gradient/,'rayas'],[/linear-gradient\(\s*(?!0deg|90deg|180deg)\d+deg/,'franja diagonal']];
// keys: 'x' = el selector contiene x; 'x$' = algún selector de la lista es exactamente x
const hits=(sel,keys)=>sel.split(',').map(s=>s.trim()).some(s=>keys.some(k=>k.endsWith('$')?s===k.slice(0,-1):s.includes(k)));
const dirty=keys=>rules.filter(r=>hits(r.sel,keys)).flatMap(r=>BAD.filter(([re])=>re.test(r.body)).map(([,w])=>r.sel+' → '+w));
const root=Object.fromEntries([...(css.match(/:root\{([^}]*)\}/)||['',''])[1].matchAll(/--([\w]+)\s*:\s*(#[0-9a-fA-F]{6})/g)].map(m=>[m[1],m[2].toLowerCase()]));
const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const ratio=(a,b)=>{const x=L(root[a]),y=L(root[b]);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test('paleta en :root',()=>{for(const k of ['paper','tile','edge','pill','ink','ink2','mute','acc','accD','onAcc','mus','teal','tealD','gold','silver','bronze','novBg','nov','medBg','med','expBg','exp','lockBg','lockInk'])assert.match(root[k]||'',/^#[0-9a-f]{6}$/,k)});
test('contraste de los textos',()=>{for(const [a,b] of [['ink','paper'],['ink2','paper'],['mute','paper'],['mute','tile'],['mute','pill'],['ink','tile'],['ink2','pill'],['nov','novBg'],['med','medBg'],['exp','expBg'],['lockInk','lockBg'],['onAcc','teal']])assert.ok(ratio(a,b)>=4.5,a+' sobre '+b+': '+ratio(a,b).toFixed(2));
 assert.ok(ratio('onAcc','acc')>=3,'botón de acento')});
test('inicio y mejores tiempos sin estilo afilado',()=>assert.deepEqual(dirty(['#menu$','#menu .card','#home','.hero','.hub','.bar','.launch','#menu .go','#today','#hiscore','#hs','.hsStage','.hsTimer']),[]));
test('foco naranja',()=>{const r=rules.find(r=>/(^|,)\s*\.gpf\b/.test(r.sel));assert.ok(r,'falta regla .gpf');assert.match(r.body,/var\(--acc\)/)});
test('inicio sin foto y con franjas',()=>{assert.doesNotMatch(css,/url\(og\.jpg\)/);const h=html.slice(html.indexOf('id="home"'),html.indexOf('class="hubBody"'));assert.match(h,/class="stripes"/)});
```

- [ ] **Step 2: Ejecutarlo y ver que falla**

Run: `node --test tests/menu-style.test.cjs`
Expected: FAIL en «paleta en :root», «inicio y mejores tiempos…» (`#menu → rayas`, `#menu .card → esquina cortada`, `#home h1 → inclinado`…), «foco naranja» e «inicio sin foto».

- [ ] **Step 3: Implementar**
  - Variables en `:root`.
  - Fredoka en `#menu`.
  - `#menu` con fondo crema liso (`#efe1c6`) hasta que llegue el póster en la Tarea 3.
  - Paneles `#menu .card` en `--paper` con radio ≈22 px y sombra doble: `0 4px 0 #dcc8a4`, más una difusa cálida.
  - Título «EasyRally» en tinta, Fredoka 700, con `.stripes` debajo. Se quita el fondo `og.jpg` de `.hero`, pero el archivo se queda: lo usa `og:image`.
  - Botón Jugar (`.launch.go`) en píldora `--acc`.
  - Rejilla de rutas en `--tile` con borde `--edge`.
  - Reto diario en píldora `--teal`.
  - Barras de botones en chips `--pill`.
  - `#hiscore` con el mismo panel, filas con bolita de medalla y separador discontinuo, y selector de tramo en píldora.
  - Se quitan los brillos que cruzan los botones (`::after`) y los textos inclinados.
  - `.gpf` y `:focus-visible` pasan al aro `var(--acc)`.
  - Se ajusta lo que el test de contraste pida.

- [ ] **Step 4: Ejecutar los tests y ver que pasan**

Run: `node --test tests/*.test.cjs`
Expected: todo PASS.

- [ ] **Step 5: Comprobar a la vista**
  - Run: `cd packaging && node web.cjs`. Servir `packaging` en `http://127.0.0.1:8791/` y abrir `/www/` a 1280×720.
  - El inicio y los mejores tiempos tienen que parecerse a `estilo-menu.html` opción A, y moverse con flechas o mando debe dejar ver el aro.

- [ ] **Step 6: Commit**

```bash
git add index.html tests/menu-style.test.cjs
git commit -m "Menú folleto de los 70: base, inicio y mejores tiempos"
```

### Task 3: Póster detrás del menú y regla del fondo

**Files:**
- Modify:
  - `index.html`: `<script src="poster.js">` junto a los demás scripts; `<div id="poster" aria-hidden="true">` como primer hijo de `#menu`; CSS del póster; `showCard()`; `refreshMenu()`; nueva `backdropFor`.
  - `packaging/web.cjs` (lista de archivos)
  - `packaging/verify.cjs` (lista `files`)
- Test: `tests/menu-style.test.cjs` (añadir)

**Interfaces:**
- Consumes: `RallyPoster.svg()` y `RallyPoster.apply(el, surf)` (Tarea 1).
- Produces:
  - `function backdropFor(state: string, paused: boolean) → 'race'|'poster'`: `'race'` si `paused` o `state==='done'`, si no `'poster'`. Va seguida del comentario `// fin backdropFor`, para poder extraerla como `readSel`.
  - `showCard(id)` pone `$('menu').dataset.back = backdropFor(state, paused)`.
  - Con `#menu[data-back=race]`, `#poster` no se ve. La Tarea 6 da el velo.

- [ ] **Step 1: Añadir los tests**

```js
const fb=html.indexOf('function backdropFor(');
const backdropFor=fb>0?new Function(html.slice(fb,html.indexOf('// fin backdropFor',fb))+'return backdropFor')():null;
test('fondo según de dónde vienes',()=>{assert.ok(backdropFor,'falta backdropFor');
 assert.equal(backdropFor('menu',false),'poster');assert.equal(backdropFor('race',true),'race');assert.equal(backdropFor('count',true),'race');assert.equal(backdropFor('done',false),'race')});
test('póster montado y enganchado',()=>{assert.match(html,/<script src="poster\.js"><\/script>/);assert.match(html,/id="poster"/);
 const i=html.indexOf('function refreshMenu('),rm=html.slice(i,html.indexOf('\nfunction ',i+1));assert.match(rm,/RallyPoster\.apply\(\$\('poster'\),STAGES\[stI\]\.surf\)/);
 assert.match(html,/dataset\.back=backdropFor\(state,paused\)/);
 for(const f of ['packaging/web.cjs','packaging/verify.cjs'])assert.match(fs.readFileSync(__dirname+'/../'+f,'utf8'),/'poster\.js'/,f)});
test('póster quieto con movimiento reducido',()=>assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*#poster/));
```

- [ ] **Step 2: Ejecutarlos y ver que fallan**

Run: `node --test tests/menu-style.test.cjs`
Expected: FAIL en los tres tests nuevos.

- [ ] **Step 3: Implementar**
  - **Montaje:** `#poster` va fijo a pantalla completa detrás de las tarjetas, con `pointer-events:none`. Se rellena una vez con `RallyPoster.svg()` al arrancar.
  - **Color:** el CSS asigna `fill: var(--ps-*)` por clase, con `transition: fill .4s, stop-color .4s`, para el fundido entre firmes. Las `ps-stripe` usan colores fijos: `s1` `--acc`, `s2` `--mus`, `s3` `--teal`.
  - **Movimiento:**
    - las nubes se desplazan muy despacio (ciclo ≥60 s);
    - el sol «respira» con una escala de 1 a 1,02 en ≈8 s;
    - con `prefers-reduced-motion: reduce`, `animation: none` en `#poster *`, como primera regla de ese `@media`, que es lo que mira el test.
  - **Firme:** en `refreshMenu()`, `RallyPoster.apply($('poster'),STAGES[stI].surf)`. `STAGES` incluye el diario, así que el diario usa su firme.
  - **Fondo:** `showCard()` pone `data-back`. `#menu[data-back=race] #poster{display:none}`.
  - **Empaquetado:** se añade `'poster.js'` a las listas de `web.cjs` y `verify.cjs`.

- [ ] **Step 4: Ejecutar los tests y ver que pasan**

Run: `node --test tests/*.test.cjs`
Expected: todo PASS.

- [ ] **Step 5: Comprobar a la vista**
  - Run: `cd packaging && node web.cjs`.
  - En `/www/`, elegir rallies de los seis firmes: Finlandia (grava), Gales (barro), Suecia (nieve), un rally de arena, Montecarlo (asfalto) y uno de tierra roja. El póster cambia con fundido, y el sol y la carretera se ven junto a los paneles.
  - Repetirlo a 844×390.

- [ ] **Step 6: Commit**

```bash
git add index.html packaging/web.cjs packaging/verify.cjs tests/menu-style.test.cjs
git commit -m "Póster de los 70 detrás del menú, según el rally elegido"
```

### Task 4: Tramos y garaje

**Files:**
- Modify: `index.html`
  - CSS de `#pick`, `#stList`, `#carList`, `.showroom`, `.tile`, `.pips` y `.medal`, y las pestañas del selector (Volver · Tramos · Garaje);
  - JS del estudio del garaje (`studio.background`, `plinth`, `edge`).
- Test: `tests/menu-style.test.cjs` (añadir)

**Interfaces:**
- Consumes: paleta, `.go` y estilos de tarjeta (Tarea 2).

- [ ] **Step 1: Añadir el test**

```js
test('tramos y garaje sin estilo afilado',()=>assert.deepEqual(dirty(['#pick','#stList','#carList','.showroom','.tile','.pips','.medal','#garage']),[]));
test('estudio del garaje en crema y arena',()=>{assert.match(html,/studio\.background=new THREE\.Color\(0xf7eedc\)/);assert.doesNotMatch(html,/0x15283d/);
 const e=html.slice(html.indexOf('const edge='),html.indexOf('\n',html.indexOf('const edge=')));assert.match(e,/0xeaa93c/)});
```

- [ ] **Step 2: Ejecutarlo y ver que falla**

Run: `node --test tests/menu-style.test.cjs`
Expected: FAIL (`#menu .tile b → letra vieja`, `#menu .pips span → inclinado`, el color del estudio).

- [ ] **Step 3: Implementar** según `a-pantallas.html` (Tramos y Garaje):
  - pestañas en interruptor de píldora;
  - tarjetas de tramo y de coche en `--tile` con borde `--edge`, y la elegida con aro `--acc`;
  - el tramo del día en `--teal`;
  - el «‹ Rallies · País» en chip;
  - etiquetas de dificultad con los pares nov, med y exp;
  - bloqueados en `--lockBg` y `--lockInk`, sin `grayscale`;
  - barras de datos (`.pips`) como pastillas redondas en `--mus` sobre `--edge`;
  - escaparate `.showroom` en `--paper` con borde `--edge`;
  - `studio.background` a `0xf7eedc`, el material de `plinth` en tono arena (≈`0xd9c49c`) y el aro `edge` a `0xeaa93c`;
  - los botones redondos de girar el coche, en chip crema.

- [ ] **Step 4: Ejecutar los tests y ver que pasan**

Run: `node --test tests/*.test.cjs`
Expected: todo PASS.

- [ ] **Step 5: Comprobar a la vista**
  - Run: `cd packaging && node web.cjs`. Abrir Tramos y Garaje en `/www/` y en `/www-demo/` (con bloqueados).
  - El coche gira sobre crema, y los textos de las tarjetas bloqueadas se leen.

- [ ] **Step 6: Commit**

```bash
git add index.html tests/menu-style.test.cjs
git commit -m "Tramos y garaje al estilo folleto; estudio del coche en crema"
```

### Task 5: Resto de menús y diálogos

**Files:**
- Modify: `index.html`. CSS de:
  - `#boards`, `#friendsPanel`, `#boardRows`, `.filters`, `.pilotRow`, `#pilotSummary`, `.liveTag`;
  - `#series`, `#events`;
  - `#cfg` y sus secciones (`#general`, `#controls`, `#guide`, `#keyList`, `#keyDef`, `.pilotGrid`);
  - logros (`#ach`, `.achs`);
  - `#firstPilot`, `#rotate`;
  - inputs y selects de `#menu`;
  - y cualquier `<dialog>` del menú.
- Also check: `boards.js`, por si genera HTML con estilos en línea del estilo viejo; si los hay, se pasan a clases.
- Test: `tests/menu-style.test.cjs` (añadir)

**Interfaces:**
- Consumes: paleta, `.stripes`, `.go`, tarjetas y chips (Tarea 2).

- [ ] **Step 1: Añadir el test**

```js
test('resto de menús y diálogos sin estilo afilado',()=>assert.deepEqual(dirty(['#boards','#friendsPanel','#boardRows','.filters','.pilotRow','#pilotSummary','.liveTag','#series','#events','#cfg','#general','#controls','#guide','#keyList','#keyDef','.pilotGrid','#ach','.achs','#firstPilot','#rotate','#menu input','#menu select']),[]));
test('boards.js sin colores del estilo viejo',()=>assert.doesNotMatch(fs.readFileSync(__dirname+'/../boards.js','utf8'),/#0c1d39|#14305a|#2a5290|#ffd21a|Racing|Chakra|skewX/));
```

- [ ] **Step 2: Ejecutarlo y ver que falla**

Run: `node --test tests/menu-style.test.cjs`
Expected: FAIL con la lista de reglas sucias (`#firstPilot → letra vieja`, `#boards #pilotSummary → letra vieja`, `.liveTag → letra vieja`, `#rotate → letra vieja`…).

- [ ] **Step 3: Implementar** con los componentes de la Tarea 2:
  - Paneles en `--paper`, botones en píldora y chips.
  - Selects e inputs en `--tile` con borde `--edge` y radio ≈12 px.
  - «En directo» en mayúsculas pequeñas con `--acc`.
  - `#rotate` a pantalla completa en `--paper`, con el icono en `--acc` y el texto en tinta.
  - `#firstPilot` como panel crema, con el título en tinta y `.stripes`.
  - Los avisos de compra del móvil, si existen, en el mismo panel.

- [ ] **Step 4: Ejecutar los tests y ver que pasan**

Run: `node --test tests/*.test.cjs`
Expected: todo PASS.

- [ ] **Step 5: Comprobar a la vista**
  - Run: `cd packaging && node web.cjs`. En `/www/` y `/www-demo/`, abrir Carrera, Campeonatos, Clasificaciones, Amigos, Ajustes (cada sección), Logros y el diálogo del apodo (con almacenamiento vacío).
  - Con la ventana estrecha y alta, ver el aviso de girar.

- [ ] **Step 6: Commit**

```bash
git add index.html boards.js tests/menu-style.test.cjs
git commit -m "Clasificaciones, temporadas, ajustes, logros y diálogos al estilo folleto"
```

### Task 6: Pantallas desde la carrera, velo cálido y avisos

**Files:**
- Modify: `index.html`
  - CSS de `#pause`, `#res`, `table.res`, `.sectorGoal`, `.sectorBest`, `.win`, `.demoRes`, `#achT`, `#c.frozen` y `#fx.frozen`, y `#menu[data-back=race]`;
  - HTML de `#pause` (`.stripes` bajo `<h1>Pausa</h1>`);
  - `resize()`.
- Test: `tests/menu-style.test.cjs` (añadir)

**Interfaces:**
- Consumes: `data-back` y `backdropFor` (Tarea 3); componentes (Tarea 2).

- [ ] **Step 1: Añadir el test**

```js
test('pausa, resultado y avisos sin estilo afilado',()=>assert.deepEqual(dirty(['#pause','#res','table.res','.sectorGoal','.sectorBest','.win','.demoRes','#achT']),[]));
test('velo cálido en lugar del gris',()=>{const f=rules.find(r=>r.sel.includes('#c.frozen'));assert.ok(f);assert.doesNotMatch(f.body,/grayscale/);
 assert.ok(rules.some(r=>r.sel.includes('#menu[data-back=race]')&&/background/.test(r.body)),'falta el velo')});
test('pausa con franjas y redibujado al cambiar tamaño',()=>{const p=html.slice(html.indexOf('id="pause"'),html.indexOf('</div>',html.indexOf('id="pause"')));assert.match(p,/class="stripes"/);
 const r=html.slice(html.indexOf('function resize('),html.indexOf('\n',html.indexOf('function resize(')));assert.match(r,/if\((frozen\|\|paused|paused\|\|frozen)\)renderer\.render\(scene,camera\)/)});
```

- [ ] **Step 2: Ejecutarlo y ver que falla**

Run: `node --test tests/menu-style.test.cjs`
Expected: FAIL en los tres tests nuevos.

- [ ] **Step 3: Implementar**
  - `#menu[data-back=race]`: fondo con un velo cálido translúcido (≈`rgba(60,38,22,.42)`), de modo que la carrera se vea detrás.
  - `#c.frozen` y `#fx.frozen`: sin `grayscale`; como mucho una desaturación ligera.
  - `#pause` como panel crema centrado, con `.stripes`, «Continuar» en `.go` y el resto en píldoras `--tile` (maqueta `a-pantallas.html`, Pausa).
  - `#res` con el mismo panel. Tabla de tiempos en Fredoka con cifras tabulares, medallas en `--gold`, `--silver` y `--bronze`, y la mejora o el objetivo de sector en chips.
  - `#achT` como píldora `--paper` con tinta `--ink`, borde `--edge` y sombra suave. Sale igual en menú y en carrera.
  - `resize()` redibuja una vez si `paused` (además de `frozen`).

- [ ] **Step 4: Ejecutar los tests y ver que pasan**

Run: `node --test tests/*.test.cjs`
Expected: todo PASS.

- [ ] **Step 5: Comprobar a la vista**
  - Run: `cd packaging && node web.cjs`.
  - En `/www/`, empezar un tramo y pausar: la carrera se ve detrás con el velo.
  - Ir a Ajustes y volver: no aparece el póster.
  - Cambiar el tamaño de la ventana en pausa: la carrera no se queda en blanco.
  - Terminar un tramo: resultado sobre la carrera cálida, sin gris, y Clasificaciones desde el resultado también sobre la carrera.
  - Ganar un logro o tocar algo bloqueado: aviso en píldora crema.

- [ ] **Step 6: Commit**

```bash
git add index.html tests/menu-style.test.cjs
git commit -m "Pausa y resultado sobre la carrera con velo cálido; avisos en píldora"
```

### Task 7: Limpieza final y repaso en todas las pantallas

**Files:**
- Modify: `index.html` (los `@font-face` de Racing y Chakra, el comentario «menús arcade» y cualquier regla sucia que quede)
- Delete:
  - `vendor/racing-sans-one-latin.woff2`
  - `vendor/chakra-petch-500-latin.woff2`
  - `vendor/chakra-petch-700-latin.woff2`
  - `vendor/RACING-CHAKRA-OFL.txt`
- Test: `tests/menu-style.test.cjs` (añadir)

- [ ] **Step 1: Añadir el test**

```js
test('ningún resto del estilo afilado en todo el CSS',()=>{const bad=rules.flatMap(r=>BAD.filter(([re])=>re.test(r.body)).map(([,w])=>r.sel+' → '+w));assert.deepEqual(bad,[])});
test('sin letras viejas en el juego ni en vendor',()=>{assert.doesNotMatch(html,/Racing|Chakra/);
 for(const f of ['racing-sans-one-latin.woff2','chakra-petch-500-latin.woff2','chakra-petch-700-latin.woff2','RACING-CHAKRA-OFL.txt'])assert.ok(!fs.existsSync(__dirname+'/../vendor/'+f),f)});
```

- [ ] **Step 2: Ejecutarlo y ver que falla**

Run: `node --test tests/menu-style.test.cjs`
Expected: FAIL (`@font-face → letra vieja` y los archivos de `vendor`).

- [ ] **Step 3: Implementar**
  - Quitar los `@font-face` y el comentario, y borrar los cuatro archivos con `git rm`.
  - Buscar con `grep -rn "racing-sans\|chakra-petch\|RACING-CHAKRA" packaging *.js *.json` y quitar cualquier referencia que quede.
  - Borrar del CSS las reglas viejas que queden huérfanas.

- [ ] **Step 4: Ejecutar todo**

Run: `node --test tests/*.test.cjs && node packaging/pace-test.cjs; echo $?`
Expected: todo PASS y `0`.

- [ ] **Step 5: Repaso a la vista (Review Focus)**
  - Run: `cd packaging && node web.cjs`.
  - En `/www/` y `/www-demo/`, a 1280×720, 844×390 y 667×375:
    - todas las pantallas de las Tareas 2–6;
    - recorrido completo con flechas y Enter (y con mando si lo hay): el aro naranja se ve en cada elemento, también sobre el botón Jugar;
    - el póster con el reto diario seleccionado;
    - nada tapado ni cortado en móvil.
  - Anotar y corregir lo que falle antes del commit.

- [ ] **Step 6: Commit**

```bash
git add -A index.html vendor tests/menu-style.test.cjs
git commit -m "Fuera las letras del menú arcade; repaso final del estilo folleto"
```
