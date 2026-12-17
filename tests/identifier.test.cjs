// Identificador de la app en tiendas y escritorio: es.sozolabs.easyrally
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const pk=path.join(__dirname,'..','packaging'),read=f=>fs.readFileSync(path.join(pk,f),'utf8');
const ID='es.sozolabs.easyrally';
test('Capacitor, Android, iOS y escritorio usan el identificador nuevo',()=>{
 assert.equal(JSON.parse(read('capacitor.config.json')).appId,ID);
 const gradle=read('android/app/build.gradle');
 assert.ok(gradle.includes('namespace = "'+ID+'"'),'namespace');assert.ok(gradle.includes('applicationId "'+ID+'"'),'applicationId');
 assert.ok(read('android/app/src/main/java/es/sozolabs/easyrally/MainActivity.java').startsWith('package '+ID+';'));
 assert.equal((read('ios/App/App.xcodeproj/project.pbxproj').match(new RegExp('PRODUCT_BUNDLE_IDENTIFIER = '+ID.replaceAll('.','\\.')+';','g'))||[]).length,2);
 assert.ok(read('desktop.cjs').includes("appBundleId:'"+ID+"'"));
});
test('no queda el identificador viejo en los archivos de packaging',()=>{
 const files=execFileSync('git',['ls-files'],{cwd:pk,encoding:'utf8'}).split('\n').filter(Boolean);
 const left=files.filter(f=>fs.existsSync(path.join(pk,f))&&/sozo3d/.test(fs.readFileSync(path.join(pk,f),'latin1')));
 assert.deepEqual(left,[]);
});
