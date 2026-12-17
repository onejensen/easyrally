const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync:run}=require('node:child_process');
(async()=>{
 const asar=await import('@electron/asar'),files=['index.html','routes.js','progress.js','boards.js','poster.js'];
 for(const name of ['darwin-arm64','darwin-x64','linux-x64','win32-x64']){
  const dir='out/EasyRally-'+name,mac=name.startsWith('darwin');
  if(mac)run('codesign',['--verify','--deep',dir+'/EasyRally.app']);
  const archive=dir+(mac?'/EasyRally.app/Contents/Resources':'/resources')+'/app.asar';
  for(const f of files)assert(fs.readFileSync('../'+f).equals(asar.extractFile(archive,'www/'+f)),name+' '+f);
  assert(asar.extractFile(archive,'www/vendor/three-r128.js').length>100000);
  console.log(name,'OK')
 }
 for(const [f,path] of [['apk/debug/app-debug.apk','assets/public/index.html'],['bundle/release/app-release.aab','base/assets/public/index.html']]){
  for(const asset of files)assert(fs.readFileSync('../'+asset).equals(run('unzip',['-p','android/app/build/outputs/'+f,path.replace('index.html',asset)])),f);console.log(f,'OK')
 }
 for(const f of files)assert(fs.readFileSync('../'+f).equals(fs.readFileSync('out/ios/Build/Products/Debug-iphonesimulator/App.app/public/'+f)));console.log('iOS Simulator OK')
})()
