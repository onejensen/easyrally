# Clasificaciones de EasyRally

El Worker recibe peticiones en /api/v1 y mantiene los resultados en un Durable Object SQLite. Se prueban con Wrangler 4.172.1. Desde la raíz del proyecto, arrancar en una carpeta temporal vacía de pruebas.

```sh
npx wrangler@4.172.1 dev --local --ip 127.0.0.1 --port 8794 --persist-to "$(mktemp -d)"
```

En otra terminal, ejecutar `node server/test.cjs`. La prueba usa exclusivamente el puerto local 8794, crea seis perfiles ficticios y tarda unos 90 segundos porque el servidor comprueba el tiempo mínimo transcurrido. Usar una base nueva para cada ejecución.

## Funcionamiento

- La web servida en localhost usa su propio origen. Los clientes empaquetados apuntan al dominio SITE del juego. Activar la API pública requiere un despliegue independiente de las compilaciones de las tiendas.
- El jugador participa voluntariamente. La clave aleatoria de su instalación se guarda en local. El código público se deriva de la clave y permite filtrar a los amigos. No hay recuperación ni sincronización de cuenta. Cambiar de país mueve todas las marcas del piloto. Cloudflare sugiere el país de la conexión antes de la primera carrera. El jugador puede corregirlo o jugar sin publicar.
- Cada salida recibe un identificador de un solo uso, vinculado al piloto, el modo, el coche y el tramo. Una nueva salida invalida la anterior. Al terminar se comprueban tiempos, parciales, distancia, muestras del fantasma, salida y meta. No hay resimulación de las entradas ni garantía contra clientes modificados.
- Las tablas por tramo muestran el mejor registro de cada jugador considerando todos los meses. La liga mensual suma hasta 1.000 puntos por tramo normal, multiplicados por el cociente entre el mejor tiempo del filtro y el propio. El diario queda fuera. El cambio de día y mes usa UTC. Reiniciar el juego para actualizar el calendario si cruza la medianoche.
- Antes de abrirlo al público, revisar límites de solicitudes, moderación de alias, costes y retención de datos. Probar también el envío con carreras reales por superficie. No usar la base de prueba para producción.
