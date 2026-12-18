# Clasificaciones de EasyRally

El Worker recibe peticiones en /api/v1 y mantiene los resultados en un Durable Object SQLite. Se prueban con Wrangler 4.172.1. Desde la raíz del proyecto, arrancar en una carpeta temporal vacía de pruebas.

```sh
npx wrangler@4.172.1 dev --local --ip 127.0.0.1 --port 8794 --persist-to "$(mktemp -d)" --var DEV_TOOLS:1 --var ADMIN_KEY:test-admin
```

`DEV_TOOLS` activa, solo en local, las herramientas de prueba de la operación `admin` (sembrar datos, contar filas leídas, limpiar con otro reloj). En producción no se define. `ADMIN_KEY` es la clave de la operación `admin`; en producción es un secreto de Cloudflare.

En otra terminal, con una base nueva para cada ejecución:

- `node server/test.cjs`: el recorrido básico. Crea seis perfiles ficticios y tarda unos 90 segundos porque el servidor comprueba el tiempo mínimo transcurrido.
- `node server/test-public.cjs [bloque ...]`: memoria, limpieza (también el cambio de mes), alarma, límites, denuncias, cupo de denuncias y filtro. Sin bloques, los ejecuta todos.
- `bash server/test-migrate.sh`: arranca la versión anterior del servidor en el puerto 8795, crea perfiles y una carrera con su fantasma, y comprueba que la versión nueva lo conserva todo. Tarda un minuto más por la carrera. No necesita el servidor de 8794.

## Funcionamiento

- La web servida en localhost usa su propio origen. Los clientes empaquetados apuntan al dominio SITE del juego. Activar la API pública requiere un despliegue independiente de las compilaciones de las tiendas.
- El jugador participa voluntariamente. La clave aleatoria de su instalación se guarda en local. El código público se deriva de la clave y permite filtrar a los amigos. No hay recuperación ni sincronización de cuenta. Cambiar de país mueve todas las marcas del piloto. Cloudflare sugiere el país de la conexión antes de la primera carrera. El jugador puede corregirlo o jugar sin publicar.
- Cada salida recibe un identificador de un solo uso, vinculado al piloto, el modo, el coche y el tramo. Una nueva salida invalida la anterior. Al terminar se comprueban tiempos, parciales, distancia, muestras del fantasma, salida y meta. No hay resimulación de las entradas ni garantía contra clientes modificados.
- Las tablas por tramo muestran el mejor registro de cada jugador considerando todos los meses. La liga mensual suma hasta 1.000 puntos por tramo normal, multiplicados por el cociente entre el mejor tiempo del filtro y el propio. El diario queda fuera. El cambio de día y mes usa UTC. Reiniciar el juego para actualizar el calendario si cruza la medianoche.
- Las clasificaciones se sirven desde memoria: la base solo se lee al cargar por primera vez la lista de un tramo o la liga del mes. Una carrera validada entra en las listas cargadas. Las listas de tramo guardan como mucho 200.000 entradas (piloto y coche, unos 50 MB); al pasarse se descargan las usadas hace más tiempo. La operación `tops` devuelve las 8 primeras posiciones de varios tramos en una sola petición, para el panel de la portada, y omite los tramos que no conoce (por ejemplo, el reto diario de ayer).
- Cada día a las 03:00 UTC se borran las salidas caducadas, los perfiles sin actividad en 365 días (con sus tiempos y denuncias) y los retos diarios de hace más de 2 días. De los meses pasados queda solo el mejor tiempo por coche, tramo y modo; esa compactación corre una vez al mes. La actividad (`seen`) se escribe una vez al día como mucho. Si la limpieza falla, el error queda en el registro del Worker y la siguiente sigue programada: lo pendiente se borra al día siguiente.
- Límite por conexión: 120 peticiones por minuto, y 10 por minuto para crear o cambiar perfil, denunciar y borrar. Al pasarse, el servidor responde 429.
- Los apodos pasan un filtro de palabras ofensivas, que también los mira con la v leída como u y con las letras repetidas juntadas («Fvck», «Shiiit»). Cualquiera puede denunciar un apodo, pero solo cuentan las denuncias de perfiles con al menos un día y una carrera publicada, una por persona y como mucho 5 al día por denunciante. Con 3 denuncias el apodo se muestra como «Piloto» hasta que su dueño lo cambie por otro que pase el filtro; volver al apodo ocultado, o a una variante suya, lo vuelve a ocultar.
- No usar la base de prueba para producción.

## Revisión de apodos

```sh
node server/admin.cjs list                 # denunciados, ocultos y vetados
node server/admin.cjs hide|show|ban|delete ID
```

La clave sale de `ADMIN_KEY` o de `server/.admin-key` (fuera de git). Por defecto usa la dirección del juego; `--url http://127.0.0.1:8794/` apunta al servidor local. `show` quita la ocultación, el veto y las denuncias. `ban` muestra el apodo como «Piloto» y no deja cambiarlo; el juego le dice al vetado que sus tiempos se guardan solo en su dispositivo. `delete` borra el perfil y sus tiempos.

## Actualizar y volver atrás

Al arrancar, el servidor sube la base a su versión de esquema y no hay migración hacia atrás:

- 2: columnas `seen`, `created`, `hidden` y `banned` en los pilotos, y tablas de denuncias y apodos ocultados.
- 3: índices `month_mode` e `idle`.
- 4: índice `by_reporter`, para el cupo diario de denuncias.

Una versión del servidor anterior a la 2 (la del commit df7533d y las previas) ya no puede crear perfiles sobre una base migrada: inserta tres columnas en una tabla que ahora tiene siete. Por eso un fallo en producción se arregla publicando una corrección, no volviendo a esa versión. Volver a una versión con esquema 3 sí funciona: el índice de la 4 no le estorba.

