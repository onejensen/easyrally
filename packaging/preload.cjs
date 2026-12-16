// Puente mínimo entre la página y Electron: pantalla completa de la ventana y salir del juego
const {contextBridge,ipcRenderer}=require('electron');
ipcRenderer.on('full',()=>window.dispatchEvent(new Event('erfull')));
contextBridge.exposeInMainWorld('ERNative',{
 name:'desktop',
 fullscreen:on=>ipcRenderer.send('full',!!on),
 isFull:()=>ipcRenderer.sendSync('isFull'),
 quit:()=>ipcRenderer.send('quit')
});
