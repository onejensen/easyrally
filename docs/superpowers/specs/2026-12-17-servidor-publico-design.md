# Servidor de clasificaciones listo para el público — diseño

Fecha: 2026-12-17 · Estado: resumen aprobado por Juanjo («si»); revisado por un constructor; decisiones nuevas marcadas como mías

## Intención

Juanjo quiere subir EasyRally a Google Play y App Store (ya tiene cuenta en las dos) y después a Steam. El juego tiene clasificaciones online opcionales: un Worker de Cloudflare (`server/worker.js`) con un Durable Object SQLite (`RallyBoard`, una sola instancia, `rally-v1`). Hoy funciona para pocos jugadores, pero no está preparado para el público:

- cada vista de una clasificación lee todas las marcas guardadas, y el plan gratis da 5 millones de filas leídas al día;
- cada mes se guarda otro fantasma por jugador, tramo, coche y modo, y el plan gratis da 1 GB por objeto;
- no hay límite de peticiones;
- no hay moderación de apodos, y Apple la exige (directriz 1.2: filtro, denuncia, bloqueo y contacto publicado);
- no hay política de privacidad ni página de borrado de datos, y las dos tiendas las piden;
- las apps llevarían grabada la dirección `easyrally.juanjensenz750.workers.dev`.

Juanjo pidió «prepara todo lo del servidor» y que se haga **gratis**. Va a comprar `sozolabs.es` para alojar ahí todos sus proyectos.

## Objetivos

1. **Todo dentro del plan gratis de Cloudflare.** Límites que importan (plan Workers Free, consultados el 2026-12-17):
   - **El límite que manda: 100 000 peticiones al día al Worker para toda la cuenta.** La comparte con los otros 4 proyectos de Juanjo.
   - Durable Object: 100 000 peticiones y 13 000 GB-s al día. Un objeto activo todo el día gasta unos 11 000.
   - Durable Object SQLite: 5 millones de filas leídas y 100 000 escritas al día, 1 GB por objeto.
   - Las páginas y archivos estáticos son gratis e ilimitados.

   **Objetivo:** unas 30 peticiones por jugador y día de uso normal, es decir, unos 3 000 jugadores al día en el plan gratis.
   - Si un día se pasa, solo se paran las clasificaciones hasta las 00:00 UTC. El juego sigue y guarda los tiempos en local, como hace hoy sin conexión, porque los archivos del juego no pasan por el Worker.
   - Si el juego crece por encima de eso, el plan de 5 $/mes lo resuelve sin tocar código. Juanjo está informado.
2. **Una vista de clasificación en caliente no lee filas.** La lectura cuesta una sola vez por tramo y modo cuando el objeto arranca, no en cada vista ni en cada carrera.
3. **El almacenamiento no crece sin control:** como mucho dos fantasmas por jugador, tramo, coche y modo, y limpieza automática de lo caducado.
4. **Límite de peticiones** por conexión, con un mensaje claro si se pasa.
5. **Moderación de apodos** que cumpla con Apple y funcione sola, sin que Juanjo tenga que revisar nada a diario.
6. **Política de privacidad y página de borrado** servidas por el mismo Worker, enlazadas desde el juego.
7. **Dirección propia:** `easyrally.sozolabs.es`. La antigua de `workers.dev` sigue funcionando.
8. **Identificador de la app** `es.sozolabs.easyrally` en lugar del provisional `es.sozo3d.easyrally`, antes de registrar las apps.

## Lo que no se hace

- No se pasa al plan de pago ni a otra base de datos.
- No hay panel web de administración: basta un script local.
- No hay recuperación de perfil ni sincronización entre dispositivos (sigue como hoy).
- No se tocan las compras (no hay compras dentro de la app).
- No se traduce el juego; solo la política tiene versión en inglés.
- Nada de Steamworks: es otro trabajo.

## Restricciones

- **La base de producción tiene datos reales.** Cualquier cambio de tablas se hace con migraciones que conservan pilotos, tiempos y fantasmas. Nada de borrar y recrear.
- **Compatibilidad:** las apps y la web ya publicadas siguen funcionando con el servidor nuevo. Se mantiene el formato de las peticiones y respuestas actuales; los campos nuevos son opcionales.
- **Límite de peticiones:** el de Cloudflare es aproximado y va por centro de datos. Si el binding `ratelimits` no estuviera disponible en el plan gratis, se usa un contador en memoria del propio Durable Object.
- **Sin marcas reales** en el juego, como siempre.
- **Despliegue, secretos y dominio** solo con el sí de Juanjo en el momento: `wrangler deploy`, `wrangler secret put`, rutas y dominio.
- **Datos de contacto (pendientes):** el nombre del responsable y el correo que se publican en la política los da Juanjo. Van en un solo sitio del código, y sin ellos no se despliega.

## Enfoques considerados

**Lecturas:**
- **A, elegido.** Mantener el único Durable Object y servir las clasificaciones desde memoria: una lista por tramo y modo con el mejor tiempo de cada piloto, cargada una vez y actualizada al validar cada carrera. Un solo objeto encaja bien en el plan gratis, porque el tiempo activo se comparte entre todas las peticiones.
- **B, descartado.** Pasar a D1: tiene el mismo límite de 5 millones de lecturas al día, así que no resuelve nada y obliga a migrar.
- **C, descartado.** Caché HTTP de Cloudflare para las respuestas: las peticiones son POST y llevan la clave del jugador. Habría que rehacer la API y las apps ya publicadas.

**Moderación:**
- **Elegido:** ocultación automática a las 3 denuncias de jugadores distintos, más un script para revisar.
- **Descartado:** una cola de revisión manual, que exige que Juanjo atienda a diario.

**Dirección:**
- **Elegido por Juanjo:** comprar `sozolabs.es`.
- **Descartado:** cambiar el subdominio de `workers.dev`. Cambiaría a la vez la dirección de los 5 proyectos de la cuenta.

## Diseño

### 1. Clasificaciones desde memoria

- **Lista en memoria por tramo y modo**, con el mejor tiempo de cada piloto en cualquier mes: id, apodo visible, país, coche y ms. Sirve:
  - las vistas por tramo: mundo, país, coche y amigos;
  - las posiciones que devuelve `finish`: mundo, nacional, coche y anterior.

  Se carga con una consulta la primera vez que se pide y se actualiza en el sitio cuando se valida una carrera o cambia un perfil (apodo, país, ocultación o borrado).
- **Memoria acotada:** si hay demasiadas listas cargadas, se descartan las menos usadas. Se vuelven a cargar con una consulta cuando se piden.
- **Liga mensual:** se calcula desde las listas o con una consulta. En los dos casos el resultado se reutiliza durante 60 s como mínimo, y una carrera nueva no obliga a recalcular antes.
- **Ghost:** sigue leyendo una fila por petición.
- **Prueba:** las respuestas son idénticas a las de la consulta actual con los mismos datos.

### 1b. Menos peticiones desde el juego

La revisión encontró que el panel de mejores tiempos del inicio cambia de tramo cada 7 s y pide cada uno al servidor, con una caché de 45 s. Eso son unas 8 peticiones por minuto por cada jugador parado en el inicio, aunque no tenga perfil online. Cambios:
- **Una sola petición para todo el panel:** una operación nueva, `tops`, que devuelve los mejores de todos los tramos del panel desde la memoria. El juego la guarda 5 minutos, y la rotación cada 7 s sigue igual pero sin red.
- **Clasificaciones:** se refrescan cada 60 s (antes 30 s) y solo con la pantalla visible.
- **Cálculo por jugador y día típico:**
  - 1 petición del país, solo al crear el perfil;
  - unas 6 del panel en media hora de menú;
  - 2 por carrera (salida y meta);
  - unas pocas vistas de Clasificaciones.

  En total, unas 30.
- Las versiones ya publicadas (la web y el artifact) siguen usando `board`, que se mantiene.

### 2. Fantasmas y limpieza

- **Al validar una carrera:** se guarda en la fila del mes actual, como hoy.
- **Limpieza diaria**, con alarma del Durable Object:
  - de los meses anteriores se conserva por jugador, tramo, coche y modo solo la fila más rápida;
  - las marcas del **reto diario** se borran a los 2 días, porque ya no se pueden consultar;
  - los perfiles **sin actividad en 12 meses** se borran con sus tiempos y denuncias. La actividad es cualquier petición firmada con su clave; se guarda en una columna nueva.
  - las salidas caducadas se borran, como hoy.
- **Prueba:** la limpieza recibe «ahora» como parámetro para que las pruebas puedan avanzar el reloj.

### 3. Límite de peticiones

- Por IP (`CF-Connecting-IP`), dos cupos:
  - **lectura y carrera:** 120 por minuto;
  - **escritura de perfil, denuncias y borrado:** 10 por minuto.
- Los cupos son generosos porque muchas redes móviles comparten IP.
- Al pasarse se responde 429 con `{"error":"Demasiadas peticiones. Espera un momento."}`, y el juego lo muestra como cualquier otro error del servidor.

### 4. Apodos: filtro, denuncia, bloqueo

- **Filtro en el servidor** al crear o cambiar el perfil:
  - normaliza el apodo: minúsculas, sin acentos, cambios típicos de números por letras (0→o, 1→i, 3→e, 4→a, 5→s, 7→t) y sin `_` ni `-`;
  - lo compara con una lista de palabras ofensivas en español e inglés, con algunas comunes de otros idiomas de los países del juego;
  - si coincide, responde «Ese apodo no está permitido. Elige otro.»;
  - la lista y la normalización van en un módulo aparte que las pruebas de Node pueden importar;
  - al migrar, se pasan por el filtro los apodos existentes y se ocultan los que no lo superen.
- **Denuncia** (`report`): un piloto con perfil denuncia el apodo de otro.
  - **Solo cuenta si quien denuncia tiene al menos una carrera validada y un perfil de más de 24 horas.** Así, tres perfiles de usar y tirar no bastan para ocultar a nadie. No se guardan IPs.
  - Esto añade una columna con la fecha de creación del perfil; los perfiles que ya existen toman la fecha de la migración.
  - Se cuenta una vez por pareja.
  - Con 3 denuncias de pilotos distintos, el apodo queda oculto: todas las respuestas lo sustituyen por «Piloto» y el código sigue visible.
  - Si el piloto denunciado cambia a un apodo que pasa el filtro, se borran sus denuncias y deja de estar oculto.
  - Un piloto **vetado** por el script no puede cambiar el apodo: siempre sale como «Piloto».
- **Bloqueo:** en el dispositivo; el servidor no cambia.
  - El perfil local guarda una lista de códigos bloqueados, hasta 100, que no aparecen en ninguna clasificación de ese jugador, incluido el panel del inicio.
  - **Las posiciones no se recalculan:** siguen siendo las reales del mundo, aunque se vea un hueco. Bloquear a alguien no debe cambiar tu puesto de verdad. Es decisión mía.
  - En el diálogo del perfil hay una lista para desbloquearlos.
- **En el juego:** cada fila de otro piloto lleva, junto al botón de amigo, un botón «⋯» con «Denunciar apodo» y «Bloquear». Los dos piden confirmación con el mismo patrón que ya usa el juego.
- **Script de revisión** `server/admin.cjs`:
  - lista los apodos denunciados y ocultos;
  - permite ocultar, mostrar, vetar y borrar un piloto;
  - habla con una operación `admin` protegida por un secreto `ADMIN_KEY` del Worker, que se guarda en local en un archivo ignorado por git.

### 5. Privacidad y borrado

- **Páginas estáticas** en el estilo folleto, publicadas con los demás archivos de la web:
  - `/privacidad` en español;
  - `/privacy` en inglés;
  - `/borrar-datos` en español con un resumen en inglés.
- **La política dice, sin adornos:**
  - qué se guarda: un código derivado de una clave aleatoria de la instalación, el apodo, el país, los tiempos y los fantasmas (posiciones del coche durante la carrera);
  - qué no: no hay anuncios, analítica, rastreo, correo ni nombre real;
  - para qué: clasificaciones y retos;
  - la base: el jugador activa el perfil online voluntariamente;
  - dónde: Cloudflare;
  - cuánto tiempo: 12 meses sin actividad;
  - la IP solo se usa al momento para limitar peticiones y sugerir el país;
  - aunque no se active el perfil, el juego consulta las clasificaciones públicas para mostrarlas, y eso no guarda nada del jugador;
  - menores: si tienes menos de 14 años, pide permiso a tu madre, padre o tutor antes de activar el perfil online;
  - cómo borrar los datos y cómo contactar.
- **Borrado:**
  - desde el juego: Clasificaciones → perfil → Eliminar (ya existe);
  - si ya no tienes el juego: escribir al correo de contacto con tu código de piloto. En cualquier caso, todo se borra solo a los 12 meses sin actividad.
- **Enlaces desde el juego:** «Privacidad» en el diálogo del perfil online y en Ajustes. Se abren en el navegador del sistema:
  - en Electron, hoy bloqueado; se permite solo para las direcciones del juego y `wa.me`;
  - en Android e iOS se comprueba.

### 6. Dirección y identificador

- **Worker:**
  - el dominio propio `easyrally.sozolabs.es` va en `wrangler.jsonc`;
  - `workers_dev: true` explícito para que la dirección antigua siga viva; Wrangler la apaga sola al añadir rutas.
- **En el juego:**
  - `SITE` pasa a `https://easyrally.sozolabs.es/`; sirve para las apps y para los enlaces de reto y amigo;
  - en la web antigua, quien siga entrando por `workers.dev` conserva su progreso, que se guarda por dirección. La dirección nueva empieza de cero, porque es otro origen. Es aceptable: es la demo.
- **Identificador** `es.sozolabs.easyrally` en:
  - `capacitor.config.json`;
  - Android: `namespace`, `applicationId` y la carpeta de `MainActivity`;
  - iOS: `PRODUCT_BUNDLE_IDENTIFIER`.

  Las apps no están publicadas, así que no hay datos de usuarios que migrar. Después se comprueba que los paquetes compilan.
- **Orden:** todo lo anterior queda preparado, pero el cambio de `SITE` y la ruta del dominio solo se despliegan cuando `sozolabs.es` esté activo en la cuenta de Cloudflare de Juanjo.

## Pruebas

- **Pruebas actuales:** `server/test.cjs` contra `wrangler dev` local y `node --test tests/*.test.cjs` siguen pasando.
- **Pruebas nuevas:**
  - respuestas de clasificación iguales antes y después de la memoria;
  - una segunda vista en caliente no lee filas, usando el contador de filas leídas de las consultas;
  - limpieza con reloj avanzado: meses colapsados, reto diario borrado, perfil inactivo borrado;
  - 429 al pasar el cupo;
  - `tops` devuelve lo mismo que `board` para cada tramo;
  - el panel del inicio hace una sola petición cada 5 minutos;
  - filtro: casos con acentos, números y guiones;
  - denuncia: no cuenta si quien denuncia no tiene carrera validada o su perfil tiene menos de 24 h; una por pareja; oculto a la tercera; visible otra vez al cambiar a un apodo limpio; un piloto vetado siempre sale como «Piloto»;
  - el bloqueo filtra las filas en Clasificaciones y en el panel del inicio, sin cambiar las posiciones;
  - la migración conserva los datos de una base con el esquema actual.

## Lo que queda al constructor

- La estructura interna de la memoria y del descarte.
- La lista concreta de palabras ofensivas.
- El texto exacto de las páginas, dentro de lo dicho arriba.
- Cómo se ven el botón «⋯» y su menú, en el estilo folleto.
- Los valores exactos de cupos y tiempos, dentro de lo dicho.

## Pendiente de Juanjo

1. El nombre del responsable y el correo de contacto para la política.
2. Comprar `sozolabs.es` y añadirlo a su cuenta de Cloudflare (plan Free).
3. El sí para desplegar, crear el secreto `ADMIN_KEY` y conectar el dominio.
