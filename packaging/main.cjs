const {app,BrowserWindow,Menu}=require('electron');
app.whenReady().then(()=>{
 Menu.setApplicationMenu(null);
 const win=new BrowserWindow({width:1366,height:840,minWidth:720,minHeight:520,backgroundColor:'#15283d',icon:__dirname+'/www/icon-512.png',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.loadFile('www/index.html');
});
app.on('window-all-closed',()=>app.quit());
