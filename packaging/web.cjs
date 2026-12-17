const fs=require('node:fs');
// www: juego completo (escritorio, móvil y artifact). www-demo: la web pública de Cloudflare
fs.mkdirSync('www',{recursive:true});
for(const f of ['index.html','routes.js','progress.js','boards.js','poster.js','vendor','icon-192.png','icon-512.png','manifest.webmanifest','og.jpg'])
 fs.cpSync('../'+f,'www/'+f,{recursive:true});
fs.rmSync('www-demo',{recursive:true,force:true});
fs.cpSync('www','www-demo',{recursive:true});
const html=fs.readFileSync('www-demo/index.html','utf8'),mark='<script src="vendor/three-r128.js"></script>';
if(!html.includes(mark))throw new Error('No encuentro dónde marcar la demo en index.html');
fs.writeFileSync('www-demo/index.html',html.replace(mark,'<script>window.ER_DEMO=true</script>\n'+mark));
