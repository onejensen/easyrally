const {app,BrowserWindow,Menu,ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path');
// preferencia de pantalla completa: por defecto sí, como en cualquier juego de escritorio
const prefFile=()=>path.join(app.getPath('userData'),'window.json');
const loadPref=()=>{try{return JSON.parse(fs.readFileSync(prefFile(),'utf8'))}catch(e){return {}}};
const savePref=p=>{try{fs.writeFileSync(prefFile(),JSON.stringify(p))}catch(e){}};
app.whenReady().then(()=>{
 Menu.setApplicationMenu(null);
 const full=loadPref().full!==false;
 const win=new BrowserWindow({width:1366,height:840,minWidth:720,minHeight:520,fullscreen:full,backgroundColor:'#15283d',icon:__dirname+'/www/icon-512.png',
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(__dirname,'preload.cjs')}});
 const setFull=on=>{win.setFullScreen(on);savePref({...loadPref(),full:on})};
 win.on('enter-full-screen',()=>win.webContents.send('full'));
 win.on('leave-full-screen',()=>win.webContents.send('full'));
 // F11 y Alt+Intro alternan la pantalla completa (sin menú de aplicación no hay atajo propio)
 win.webContents.on('before-input-event',(e,i)=>{
  if(i.type==='keyDown'&&(i.key==='F11'||(i.alt&&i.key==='Enter'))){e.preventDefault();setFull(!win.isFullScreen())}
 });
 ipcMain.on('full',(e,on)=>setFull(!!on));
 ipcMain.on('isFull',e=>{e.returnValue=win.isFullScreen()});
 ipcMain.on('quit',()=>app.quit());
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.loadFile('www/index.html');
});
app.on('window-all-closed',()=>app.quit());
