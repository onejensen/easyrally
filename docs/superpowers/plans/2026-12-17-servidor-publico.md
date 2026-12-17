# Servidor de clasificaciones para el público — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dejar el servidor de clasificaciones de EasyRally listo para jugadores de las tiendas, dentro del plan gratis de Cloudflare: memoria, limpieza, límites, moderación, privacidad, identificador y dominio propio.

**Architecture:** el Worker y su único Durable Object `RallyBoard` (`server/worker.js`) siguen siendo uno.

- **Memoria:** el objeto guarda en memoria las listas de mejores tiempos y las actualiza en el sitio. La base solo se lee al cargar una lista.
- **Mantenimiento:** una alarma diaria limpia la base y las migraciones añaden columnas sin tocar los datos.
- **Moderación:** el filtro vive en `server/moderation.mjs`, que también pueden importar las pruebas de Node.
- **Juego:** `boards.js` gana `tops`, el bloqueo y el menú «⋯».
- **Privacidad:** las páginas legales son archivos estáticos.

**Tech Stack:** Cloudflare Workers + Durable Objects SQLite (Wrangler 4.172.1), binding `ratelimits`, JavaScript sin dependencias, `node --test`, Electron y Capacitor 8 en `packaging/`.

**Spec:** `docs/superpowers/specs/2026-12-17-servidor-publico-design.md`

## Global Constraints

- **Plan gratis.** Objetivo: unas 30 peticiones por jugador y día; una vista de clasificación en caliente lee 0 filas.
- **La base de producción tiene datos reales:** las migraciones conservan pilotos, tiempos y fantasmas, nada de borrar y recrear. Una base nueva pasa por las mismas migraciones que la de producción.
- **Compatibilidad:** `board`, `start`, `finish`, `ghost`, `friends`, `profile`, `remove` y `country` mantienen el formato de petición y respuesta. Los campos nuevos son opcionales.
- **Apodo oculto:** se muestra como `Piloto` en todas las respuestas.
- **Mensaje 429:** `{"error":"Demasiadas peticiones. Espera un momento."}`.
- **Filtro de apodos:** `Ese apodo no está permitido. Elige otro.`
- Sin marcas reales en archivos del juego.
- **Con el sí de Juanjo en el momento:** desplegar, crear secretos, añadir rutas o dominios, hacer push y actualizar el artifact.
- **Contacto pendiente:** nombre y correo en `legal/contact.json`. Sin ellos no se despliega.
- **Mensajes de commit** en español y terminados en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Pruebas del juego:** `node --test tests/*.test.cjs`.
- **Servidor local para pruebas,** desde la raíz y con una base nueva cada vez: `npx wrangler@4.172.1 dev --local --ip 127.0.0.1 --port 8794 --persist-to "$(mktemp -d)" --var DEV_TOOLS:1 --var ADMIN_KEY:test-admin`.

## Review Focus

1. **El objeto se reinicia a mitad del día:** una carrera que llega con las listas sin cargar debe quedar en la base y aparecer en la siguiente vista (prueba en Tarea 2).
2. **Empates de tiempo y de puntos:** las posiciones y el orden deben coincidir con la consulta SQL actual (prueba en Tarea 2, datos con empates).
3. **Cambio de mes UTC:** la liga solo cuenta el mes actual, y una carrera del día 1 entra en el mes nuevo (prueba en Tarea 2).
4. **Apodo cambiado, oculto o perfil borrado con listas cargadas:** la siguiente vista ya lo refleja, sin esperar (pruebas en Tareas 2 y 5).
5. **Apodo oculto en todas las salidas:** también en `friends`, `tops` y el panel del inicio (prueba en Tarea 5).

---

### Task 1: Esquema, migración, filtro de apodos y herramientas de prueba

**Files:**
- Create: `server/moderation.mjs`
- Create: `tests/moderation.test.cjs`
- Create: `server/test-public.cjs`
- Create: `server/test-migrate.sh`
- Create: `server/test-migrate.cjs`
- Modify: `server/worker.js`
- Modify: `server/README.md`
- Modify: `.gitignore`

**Interfaces:**
- Produces (`server/moderation.mjs`):
  - `export const HIDDEN_ALIAS='Piloto'`
  - `export function normalize(alias:string):string` — minúsculas, sin acentos (NFD sin marcas), 0→o 1→i 3→e 4→a 5→s 7→t, sin `_` ni `-`.
  - `export function offensive(alias:string):boolean` — si `normalize(alias)` contiene alguna palabra de la lista (español e inglés, más unas pocas de it/pt/fr/de/sv/fi).
- Produces (DO `RallyBoard`):
  - `migrate(now:number):void` — se llama en el constructor y es idempotente. Hace cuatro cosas:
    - añade a `pilots` las columnas `seen INTEGER`, `created INTEGER`, `hidden INTEGER DEFAULT 0` y `banned INTEGER DEFAULT 0` (comprueba con `PRAGMA table_info` si ya existen); `seen` y `created` vacíos toman `now`;
    - crea `reports(target TEXT, reporter TEXT, ts INTEGER, PRIMARY KEY(target, reporter))`, el índice `months ON scores(month)` y una tabla `meta(k TEXT PRIMARY KEY, v)`;
    - al pasar a `meta.schema=2`, marca `hidden=1` en los pilotos cuyo apodo da `offensive`;
    - mantiene los `CREATE TABLE` actuales tal cual.
  - `query(sql,...args)` — suma `cursor.rowsRead` a `this.stats.rowsRead`.
  - `alias(p)` — devuelve `HIDDEN_ALIAS` si `p.hidden||p.banned`, si no `p.alias`. Lo usan todas las salidas.
- Produces (API): operación `admin` `{admin, action, ...}`, que comprueba `admin===env.ADMIN_KEY` o responde 403.
  - Solo con `env.DEV_TOOLS==='1'`:
    - `seed{pilots:[{id,alias,country,created,seen,hidden,banned}],scores:[{id,stage,car,mode,month,ms,trace}]}`;
    - `stats` devuelve `{rowsRead}` y pone el contador a 0.
  - `env` llega al objeto con `super(ctx,env)`.
- Produces (`profile`): rechaza con 400 y el mensaje del filtro si `offensive(alias)`.

- [ ] **Step 1:** escribir `tests/moderation.test.cjs` (importa el módulo con `await import('../server/moderation.mjs')`).
  - `normalize('Ñándú_-07')==='nanduot'`.
  - `offensive` es `true` para `Cabron_9`, `C4BR0N`, `puta-ma` y `fuck1`.
  - `offensive` es `false` para `Prueba0`, `Onejensen`, `Sebastian`, `Scunthorpe` y `Cassandra`. La lista evita falsos positivos con palabras cortas como `ass` y `cul`: esas solo cuentan si son el apodo entero.
- [ ] **Step 2:** `node --test tests/moderation.test.cjs`. Expected: FAIL, el módulo no existe.
- [ ] **Step 3:** crear `server/moderation.mjs` con lo descrito.
- [ ] **Step 4:** `node --test tests/moderation.test.cjs`. Expected: PASS.
- [ ] **Step 5:** escribir `server/test-migrate.cjs <old|new>` (puerto 8795) y `server/test-migrate.sh`.
  - El `.sh` saca la versión anterior con `git show df7533d:server/worker.js > server/.old-worker.mjs`.
  - Arranca `wrangler dev server/.old-worker.mjs` con una base temporal, ejecuta `old`, lo para, arranca la versión nueva sobre la misma base con `--var DEV_TOOLS:1 --var ADMIN_KEY:test-admin` y ejecuta `new`.
  - Al terminar borra `.old-worker.mjs`.
  - `old` crea dos perfiles, `Prueba0` y `Cabron_9`, y guarda claves e ids en `/tmp` de la sesión.
  - `new` comprueba con `friends` que salen `Prueba0` y `Piloto`, y que `profile` con la clave de `Prueba0` sigue respondiendo con el mismo id.
- [ ] **Step 6:** `bash server/test-migrate.sh`. Expected: FAIL en `new`, porque `Cabron_9` sigue visible.
- [ ] **Step 7:** implementar `migrate`, `alias()`, el contador de `query`, `admin` (seed y stats) y el filtro en `profile`.
- [ ] **Step 8:** `bash server/test-migrate.sh`. Expected: `PASS migrate`.
- [ ] **Step 9:** crear `server/test-public.cjs`. Llama a `http://127.0.0.1:8794/api/v1/` y define:
  - `call(op, body, ok=true, client='t')`, que envía la cabecera `X-Test-Client: client`;
  - `seed(data)`;
  - `stats()`;
  - un primer bloque «filtro»: `profile` con alias `Cabron_9` → 400 con el mensaje del filtro.

  Ejecutarlo con el servidor local: `PASS filtro`.
- [ ] **Step 10:** `.gitignore`: añadir `server/.admin-key` y `server/.old-worker.mjs`. `server/README.md`: explicar el comando local con `--var` y cómo ejecutar los tres scripts de prueba.
- [ ] **Step 11:** `node --test tests/*.test.cjs` y `node server/test.cjs` contra el servidor local. Expected: todo PASS.
- [ ] **Step 12:** commit «Servidor: migración del esquema, filtro de apodos y herramientas de prueba».

### Task 2: Clasificaciones desde memoria y operación `tops`

**Files:**
- Modify: `server/worker.js`
- Modify: `server/test-public.cjs`

**Interfaces:**
- Consumes: `query`, `stats`, `seed` y `alias()` de la Tarea 1.
- Produces (DO):
  - `this.pilots: Map<id,{alias,country,hidden,banned}>`, cargado entero la primera vez que se necesita.
  - `stageList(mode, stage): Array<{id,car,ms}>`:
    - guarda el mejor tiempo de cada piloto con cada coche, en cualquier mes;
    - se carga con una consulta `SELECT id,car,min(ms) ... GROUP BY id,car`;
    - las listas van en un `Map` con un máximo de 200; al pasar de ahí se descarta la usada hace más tiempo.
  - `leagueList(mode): {month, rows: Array<{id,stage,car,ms}>}`:
    - mejor tiempo del mes actual por piloto, tramo de 3 letras y coche;
    - se recarga si cambia el mes UTC.
  - `boardMem({id,stage,mode,car,country,month,friends})` devuelve lo mismo que hoy `board()`: `{rows,mine,month}`, con filas `id, alias, country, car, ms, pos, total, prev` en tramos y `id, alias, country, points, stages, pos, total, prev` en la liga.
    - El orden, `rank()`, `lag` y el corte en 50 más el propio piloto, igual que la consulta SQL actual.
    - El resultado de la liga sin amigos se guarda 60 s por `(mode,car,country)`.
  - La función SQL actual se renombra `boardSQL` y solo se usa si la petición trae `legacy:true` y `env.DEV_TOOLS==='1'`.
  - `finish` actualiza la base como hoy y luego `stageList` y `leagueList` si están cargadas. Las posiciones que devuelve salen de `stageList`, con la misma forma: `{world:{pos,prev,ms},national:{pos},vehicle:{pos}}`.
  - `profile` y `remove` actualizan `this.pilots` y las listas cargadas.
- Produces (API): `tops {mode, stages:[≤60 ids válidos], key?}` → `{tops:{[stageId]:{rows: primeras 8 filas, mine}}, month}`. Las filas son las mismas que da `boardMem` sin filtros.

- [ ] **Step 1:** añadir a `server/test-public.cjs` el bloque «memoria».
  - **Datos sembrados:**
    - 12 pilotos de 3 países;
    - 2 tramos (`fin`, `fin2`), 2 modos y 3 coches;
    - empates exactos de ms, entre ellos dos pilotos con el mismo tiempo en `fin` Sport;
    - filas de este mes y del anterior;
    - un piloto con `hidden:1`.
  - **Comprobaciones:**
    - para cada combinación de `{stage:fin|fin2|league, mode, car:''|'trueno', country:''|'ES', friends:null|[2 ids]}`, con y sin `key` de un piloto sembrado, `board` y `board` con `legacy:true` dan exactamente lo mismo (`deepEqual`);
    - `tops{mode:'Sport',stages:['fin','fin2']}` coincide con `board` sin filtros, recortado a 8 filas;
    - con la lista ya cargada, `stats()`, otra vez `board` y otra vez `stats()` dan `rowsRead===0`;
    - una carrera validada con `start`/`finish` (ms corto en `fin`, con espera como en `test.cjs`) aparece en la siguiente vista, y en la liga solo si es de este mes.
- [ ] **Step 2:** ejecutar `node server/test-public.cjs` contra el servidor local. Expected: FAIL, porque `legacy` se ignora o `rowsRead>0`.
- [ ] **Step 3:** implementar `stageList`, `leagueList`, `boardMem`, `tops` y la actualización desde `finish`, `profile` y `remove`.
- [ ] **Step 4:** `node server/test-public.cjs` y `node server/test.cjs`. Expected: PASS los dos.
- [ ] **Step 5:** commit «Servidor: clasificaciones desde memoria y operación tops».

### Task 3: Limpieza diaria y actividad

**Files:**
- Modify: `server/worker.js`
- Modify: `server/test-public.cjs`

**Interfaces:**
- Consumes: el esquema de la Tarea 1 y las listas de la Tarea 2.
- Produces:
  - Cada petición con `key` de un piloto existente pone `seen=now` como mucho una vez por día UTC y por piloto. Lleva en memoria el último día escrito.
  - `cleanup(now:number):{starts,pilots,daily,collapsed}`:
    1. borra las salidas con `ts<now-1800000`;
    2. borra pilotos con `seen<now-365*86400000`, junto con sus `scores` y sus `reports` como denunciado y como denunciante;
    3. borra los `scores` del reto diario, `stage GLOB 'd[0-9]*'`, con `stage<'d'+day(now-2*86400000)`;
    4. de los meses anteriores al actual, conserva por `(id,stage,car,mode)` solo la fila con menor `ms` (en empate, la del mes más antiguo);
    5. vacía todas las listas y cachés en memoria.
  - `alarm()` ejecuta `cleanup(Date.now())` y programa la siguiente a las 03:00 UTC. El constructor programa una con `blockConcurrencyWhile` si no hay ninguna.
  - `admin` `cleanup{now}`, solo con DEV_TOOLS.

- [ ] **Step 1:** bloque «limpieza» en `test-public.cjs`.
  - **Datos sembrados:**
    - piloto A con `seen` de hace 400 días y un tiempo;
    - piloto B activo, con 3 filas de meses pasados (ms 80000, 78000 y 79000) y 1 de este mes para la misma clave;
    - filas del reto diario de hace 5 días y de hoy.
  - **Comprobaciones:** tras `admin cleanup{now:Date.now()}`:
    - A no aparece en `friends`;
    - a B le queda la fila de 78000 más la del mes actual (lo dice la respuesta y `board` muestra su mejor tiempo);
    - el reto de hace 5 días ya no tiene filas y el de hoy sí.
  - Además: dos `board` con la misma `key` en el mismo día → `stats` muestra que la segunda no escribe.
- [ ] **Step 2:** ejecutar. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `node server/test-public.cjs`, `node server/test.cjs` y `bash server/test-migrate.sh`. Expected: PASS.
- [ ] **Step 5:** commit «Servidor: limpieza diaria de fantasmas, retos y perfiles inactivos».

### Task 4: Límite de peticiones

**Files:**
- Modify: `wrangler.jsonc`
- Modify: `server/worker.js`
- Modify: `server/test-public.cjs`

**Interfaces:**
- Produces:
  - En `wrangler.jsonc`, `ratelimits`:
    - `API_LIMIT` (`namespace_id` `"1001"`, `limit` 120, `period` 60);
    - `WRITE_LIMIT` (`"1002"`, `limit` 10, `period` 60).
  - En el Worker, antes de pasar al objeto:
    - la clave es `CF-Connecting-IP`, o `local` si falta; con `env.DEV_TOOLS==='1'` se le suma la cabecera `X-Test-Client`;
    - `profile`, `report` y `remove` gastan de `WRITE_LIMIT`, y todas las operaciones gastan de `API_LIMIT`;
    - si se pasa, responde 429 con el mensaje de las restricciones globales;
    - `country` también cuenta;
    - si el binding no existe (`env.API_LIMIT` indefinido), no se limita y el Worker no falla.
- [ ] **Step 1:** bloque «límite»: 10 `profile` válidos con `client='rl1'` dan 200 y el 11.º da 429 con el mensaje exacto. Después, `board` con `client='rl2'` sigue dando 200.
- [ ] **Step 2:** ejecutar. Expected: FAIL, el 11.º da 200.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** las tres pruebas del servidor y `node --test tests/*.test.cjs`. Expected: PASS. Las demás pruebas usan clientes distintos, así que no chocan con el límite.
- [ ] **Step 5:** commit «Servidor: límite de peticiones por conexión».

### Task 5: Denuncias, ocultación, veto y script de revisión

**Files:**
- Modify: `server/worker.js`
- Create: `server/admin.cjs`
- Modify: `server/test-public.cjs`
- Modify: `server/README.md`

**Interfaces:**
- Consumes: `reports`, `hidden`, `banned`, `created` y `alias()` de la Tarea 1, y las listas de la Tarea 2.
- Produces (API):
  - `report {key, target}` → `{ok:true}`.
    - Errores: piloto inexistente; sin perfil («Activa tu perfil online para denunciar.»); denunciarse a sí mismo.
    - Solo cuenta (`INSERT OR IGNORE`) si quien denuncia tiene una fila en `scores` y `created<now-86400000`.
    - Con 3 denuncias distintas, `hidden=1` y se actualiza `this.pilots`.
  - `profile`:
    - si el piloto está `banned`, responde 400 «No puedes cambiar el apodo.»;
    - si el apodo cambia y pasa el filtro, borra sus `reports` y pone `hidden=0`.
- Produces (`admin`, siempre con la clave):
  - `list` → `{pilots:[{id,alias,country,reports,hidden,banned}]}` con los pilotos que tienen denuncias, están ocultos o están vetados;
  - `hide{id}`, `show{id}` (pone `hidden=0` y borra sus `reports`), `ban{id}` y `delete{id}` (como `remove`).
- Produces (`server/admin.cjs`): `node server/admin.cjs <list|hide|show|ban|delete> [ID] [--url URL]`.
  - La URL por defecto es la `SITE` de `index.html`.
  - La clave sale de `ADMIN_KEY` o de `server/.admin-key`.
  - Imprime una tabla legible.

- [ ] **Step 1:** bloque «denuncias»:
  - el piloto R1 es nuevo y no tiene carrera: su denuncia no cuenta (`admin list` muestra 0);
  - con R1–R3 sembrados con `created` de hace 2 días y una fila en `scores`, dos denuncias de R1 cuentan 1;
  - con 3 denunciantes, el objetivo sale como `Piloto` en `board`, `tops` y `friends`;
  - si el objetivo cambia a `Limpio1`, vuelve a verse;
  - `ban` → sale `Piloto` y `profile` responde «No puedes cambiar el apodo.»;
  - `show` lo devuelve a la normalidad;
  - `delete` lo quita de `board`.
- [ ] **Step 2:** ejecutar. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `ADMIN_KEY=test-admin node server/admin.cjs list --url http://127.0.0.1:8794/` imprime la tabla. Pruebas del servidor: PASS.
- [ ] **Step 5:** commit «Servidor: denuncias de apodos, ocultación, veto y script de revisión».

### Task 6: Juego — panel con una petición, refresco y bloqueo

**Files:**
- Modify: `boards.js`
- Modify: `index.html`
- Create: `tests/boards-client.test.cjs`

**Interfaces:**
- Consumes: `tops` y `report` de las Tareas 2 y 5.
- Produces (`boards.js`):
  - `createBoards.hide(rows:Array<{id}>, blocked:string[]):Array`, función pura: quita las filas bloqueadas sin tocar `pos`.
  - `boards.tops(stageIds:string[], mode):Promise<{[id]:{rows,mine}}>`: una sola petición `tops` que se guarda 5 minutos por `(mode, lista)`.
  - `boards.visible(rows)` aplica `hide` con la lista bloqueada del perfil.
  - `profile.blocked:string[]`, como mucho 100; los perfiles guardados sin el campo cargan como `[]`.
  - Ya no se usa `top(stage,mode)`.
  - El `setInterval` de refresco pasa a 60000 y sigue dependiendo de `live()`.
- Produces (`index.html`):
  - `hsShow` usa `boards.tops(hsIds(), CFG.mode)` y `boards.visible`.
  - Cada fila de otro piloto lleva un botón `.pilotMore` «⋯» (aria-label «Más opciones · ALIAS») que abre un menú en línea con «Denunciar apodo» y «Bloquear»:
    - las dos opciones piden confirmación con `confirm()`, como ya hace el juego;
    - la denuncia responde «Gracias. Lo revisaremos.»;
    - sin perfil: «Activa tu perfil online para denunciar.»
  - En el diálogo del perfil (`#pilotHome`), la lista «Bloqueados» tiene un botón «Desbloquear» por código.
  - Todo va en el estilo folleto, con objetivos táctiles de 42 px o más y foco visible.

- [ ] **Step 1:** `tests/boards-client.test.cjs`:
  - carga `boards.js` con `vm` y comprueba `createBoards.hide([{id:'A',pos:1},{id:'B',pos:2},{id:'C',pos:3}],['B'])` → ids `A,C` con `pos` 1 y 3;
  - en el texto de `boards.js`, `30000` ya no aparece en el refresco y sí `60000`;
  - `boards.js` llama a `api('tops'` y ya no tiene `async function top(`;
  - `index.html` usa `boards.tops(`.
- [ ] **Step 2:** `node --test tests/boards-client.test.cjs`. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `node --test tests/*.test.cjs`. Expected: PASS.
- [ ] **Step 5:** comprobación en la ventana Electron de pruebas (CDP 9333) con el servidor local en 8794, que sirve `packaging/www-demo`. Sembrar 3 pilotos y abrir el inicio:
  - en 60 s de rotación del panel se hace una sola petición `tops`;
  - bloquear a un piloto lo quita del panel y de Clasificaciones, y las posiciones no cambian;
  - una captura del menú «⋯» abierto en 844×390 muestra que se ve bien.
- [ ] **Step 6:** commit «Juego: panel del inicio con una petición, refresco cada minuto, denunciar y bloquear».

### Task 7: Privacidad, borrado y enlaces externos

**Files:**
- Create: `legal/contact.json` (`{"name":"","email":""}`)
- Create: `legal/privacidad.html`
- Create: `legal/privacy.html`
- Create: `legal/borrar-datos.html`
- Create: `packaging/links.cjs`
- Create: `tests/legal.test.cjs`
- Modify: `packaging/web.cjs`
- Modify: `packaging/main.cjs`
- Modify: `index.html`
- Modify: `tests/names.test.cjs`

**Interfaces:**
- Produces:
  - **Páginas:** autocontenidas, con CSS en línea del estilo folleto y Fredoka desde `vendor/`. Contienen `{{NOMBRE}}` y `{{CORREO}}`; el contenido es el de la spec, sección 5.
  - **`web.cjs`:** las copia a `www/` y `www-demo/` como `privacidad.html`, `privacy.html` y `borrar-datos.html`, sustituyendo los marcadores con `legal/contact.json` si están rellenos. Así se sirven en `/privacidad`, `/privacy` y `/borrar-datos`.
  - **`packaging/links.cjs`:** `isExternalAllowed(url:string):boolean`, `true` solo para `https:` en `easyrally.sozolabs.es`, `easyrally.juanjensenz750.workers.dev` y `wa.me`.
  - **`main.cjs`:** `setWindowOpenHandler(({url})=>{if(isExternalAllowed(url))shell.openExternal(url);return{action:'deny'}})`. `will-navigate` hace lo mismo con las URL externas permitidas.
  - **`index.html`:** un enlace «Privacidad» a `SITE+'privacidad'` en `#pilotHome` y en `#cfg`. Lleva `target="_blank"` en la web y, en las builds nativas (`nativePlugins`), sin `target`, para que Capacitor lo abra fuera.
- [ ] **Step 1:** `tests/legal.test.cjs`:
  - las tres páginas existen y tienen `{{CORREO}}`;
  - mencionan 12 meses, «14 años», la clave aleatoria, el apodo, el país y los fantasmas;
  - `isExternalAllowed` acepta `https://easyrally.sozolabs.es/privacidad` y `https://wa.me/?text=x`, y rechaza `http://easyrally.sozolabs.es/`, `https://evil.example/` y `javascript:alert(1)`;
  - `index.html` enlaza a `privacidad` dos veces;
  - un build con un `contact.json` de prueba (copia temporal con `name` y `email` de ejemplo) deja `www-demo/privacidad.html` sin `{{`.

  Además, añadir `legal/*.html` a los archivos que revisa `tests/names.test.cjs`.
- [ ] **Step 2:** `node --test tests/legal.test.cjs`. Expected: FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `node --test tests/*.test.cjs`. Expected: PASS. En Electron, pulsar «Privacidad» no navega fuera del juego; la llamada a `openExternal` se ve en el log.
- [ ] **Step 5:** commit «Política de privacidad, página de borrado y enlaces externos».

### Task 8: Identificador `es.sozolabs.easyrally`

**Files:**
- Modify: `packaging/capacitor.config.json`
- Modify: `packaging/android/app/build.gradle`
- Move: `packaging/android/app/src/main/java/es/sozo3d/easyrally/MainActivity.java` → `.../es/sozolabs/easyrally/MainActivity.java`, con su línea `package`
- Modify: `packaging/ios/App/App.xcodeproj/project.pbxproj` (2 sitios)
- Modify: `packaging/README.md`
- Create: `tests/identifier.test.cjs`

- [ ] **Step 1:** `tests/identifier.test.cjs`:
  - los cuatro archivos usan `es.sozolabs.easyrally`;
  - no queda `sozo3d` en `packaging/`, sin contar `node_modules`, `out`, `www` y `www-demo`.
- [ ] **Step 2:** ejecutar. Expected: FAIL.
- [ ] **Step 3:** cambiar los cuatro sitios y actualizar la nota de `packaging/README.md`.
- [ ] **Step 4:** `node --test tests/*.test.cjs` → PASS. Después, `cd packaging && npm run sync && bash android-build.sh && bash ios-build.sh`. Expected: los dos terminan sin error. Si falta alguna herramienta, se registra como ruling y no se cambia nada para esquivarlo.
- [ ] **Step 5:** commit «Identificador de la app: es.sozolabs.easyrally».

### Task 9: Dominio `easyrally.sozolabs.es` (solo cuando esté activo)

**Files:**
- Modify: `wrangler.jsonc`
- Modify: `index.html` (`SITE`)
- Modify: `tests/legal.test.cjs`

- [ ] **Step 1:** comprobar con `dig +short NS sozolabs.es` que los servidores de nombres son de Cloudflare. Si no lo son, **parar**: registrar `Task 9: pendiente — sozolabs.es no está activo` y saltar a la Tarea 10.
- [ ] **Step 2:** test:
  - `SITE==='https://easyrally.sozolabs.es/'`;
  - `wrangler.jsonc` tiene `routes:[{pattern:'easyrally.sozolabs.es',custom_domain:true}]` y `workers_dev:true`.

  Expected: FAIL.
- [ ] **Step 3:** cambiarlo. Test: PASS. Commit «Dirección propia: easyrally.sozolabs.es».

### Task 10: Despliegue (solo con el sí de Juanjo)

- [ ] **Step 1:** **parar y pedir** a Juanjo:
  - los datos de `legal/contact.json` si faltan;
  - el sí para crear el secreto `ADMIN_KEY` (`openssl rand -hex 32`, guardado en `server/.admin-key` con permisos 600) y para `wrangler deploy`.
- [ ] **Step 2:** con el sí:
  - `npx wrangler@4.172.1 secret put ADMIN_KEY < server/.admin-key`;
  - `rm -rf packaging/www packaging/www-demo && npx wrangler@4.172.1 deploy`.

  Si `ratelimits` se rechaza en el plan gratis, registrar un ruling: se despliega sin el binding (el Worker ya lo tolera) y se avisa a Juanjo.
- [ ] **Step 3:** comprobaciones contra producción:
  - `country` y `board` de la liga responden;
  - `tops` responde;
  - `/privacidad`, `/privacy` y `/borrar-datos` dan 200 sin `{{`;
  - `node server/admin.cjs list` funciona;
  - los pilotos que ya había siguen en `board`.
