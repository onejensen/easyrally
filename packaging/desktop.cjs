const fs=require('node:fs');
(async()=>{
 const {packager}=await import('@electron/packager');
 const dir='out/source';
 fs.mkdirSync(dir,{recursive:true});
 fs.cpSync('www',dir+'/www',{recursive:true});
 fs.copyFileSync('main.cjs',dir+'/main.cjs');
 fs.copyFileSync('preload.cjs',dir+'/preload.cjs');
 fs.copyFileSync('links.cjs',dir+'/links.cjs');
 const {name,version,main}=require('./package.json');
 fs.writeFileSync(dir+'/package.json',JSON.stringify({name,version,main}));
 for(const [platform,arch] of [['darwin','arm64'],['linux','x64'],['win32','x64'],['darwin','x64']]){
 try{ const [target]=await packager({dir,appBundleId:'es.sozolabs.easyrally',icon:platform==='darwin'?'out/Rally.icns':undefined,out:'out',name:'EasyRally',electronVersion:require('./node_modules/electron/package.json').version,platform,arch,asar:true,overwrite:true,prune:false});
 if(platform==='darwin'){
  const app=target+'/EasyRally.app',run=require('node:child_process').execFileSync;
  run('codesign',['--force','--deep','--sign','-',app]);
  run('codesign',['--verify','--deep',app])
 }
 console.log(target); }catch(e){console.error(platform,arch,e.message);process.exitCode=1}
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
