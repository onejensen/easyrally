# EasyRally · compilaciones locales

El juego se edita en el index.html de la raíz. Los paquetes usan copias locales. La carpeta packaging queda excluida del despliegue web. Los proyectos usan el identificador es.sozolabs.easyrally, el que se registra en Google Play y en App Store Connect. No cambiarlo una vez publicada la app: las tiendas lo tratan como otra aplicación.

## Recompilar en Mac

Desde packaging, con Node 22, Xcode, JDK 21 y Android SDK 36 instalados, ejecutar en orden

```sh
npm ci --ignore-scripts
bash icons.sh
npm run sync
npm run desktop
bash android-build.sh
bash ios-build.sh
bash archive.sh
```

Los scripts sustituyen los resultados locales anteriores. El último comprueba las firmas ad hoc de macOS y compara el HTML de cada paquete con el original antes de generar out/builds y SHA256SUMS.

## Pruebas

Descomprimir el paquete de escritorio entero. En Mac ejecutar EasyRally.app, en Windows EasyRally.exe y en Linux ./EasyRally desde su carpeta. Conservar los permisos y enlaces simbólicos al extraer. En Android el APK es de depuración. El ZIP de iOS solo sirve para el simulador de Xcode.

El progreso se guarda por instalación y perfil. Los tramos de Carrera se guardan en la meta, con hasta tres estrellas por tramo. Un campeonato nuevo reemplaza la partida de campeonato anterior. No hay sincronización entre equipos. No cambiar el identificador o el origen del almacenamiento sin planificar una migración.

## Antes de vender

Probar rendimiento, controles, pausa, audio y actualización con datos previos en hardware real. Configurar firma de distribución, iconos definitivos, versiones y fichas. Para Steam se conservan las carpetas sin comprimir de cada sistema en out. Faltan los identificadores de Steamworks, los depósitos y las pruebas de lanzamiento desde Steam. Los logros son locales. Los tiempos se comparten solo con el perfil online activado y el servidor disponible. Ver ../server/README.md.
