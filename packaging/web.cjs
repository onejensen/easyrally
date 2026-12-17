const fs=require('node:fs'),path=require('node:path');
// www: juego completo (escritorio, móvil y artifact). www-demo: la web pública de Cloudflare
// WEB_OUT y WEB_CONTACT solo cambian para las pruebas
const root=path.join(__dirname,'..'),out=process.env.WEB_OUT||__dirname,www=path.join(out,'www'),demo=path.join(out,'www-demo');
fs.mkdirSync(www,{recursive:true});
for(const f of ['index.html','routes.js','progress.js','boards.js','poster.js','vendor','icon-192.png','icon-512.png','manifest.webmanifest','og.jpg'])
 fs.cpSync(path.join(root,f),path.join(www,f),{recursive:true});
// privacidad y borrado, con el contacto de legal/contact.json si está rellenado
let contact={};
try{contact=JSON.parse(fs.readFileSync(process.env.WEB_CONTACT||path.join(root,'legal','contact.json'),'utf8'))}catch{}
if(!contact.name||!contact.email)console.warn('Aviso: legal/contact.json está vacío; las páginas de privacidad salen con {{NOMBRE}} y {{CORREO}}.');
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
for(const f of ['privacidad.html','privacy.html','borrar-datos.html']){
 let page=fs.readFileSync(path.join(root,'legal',f),'utf8');
 if(contact.name)page=page.replaceAll('{{NOMBRE}}',esc(contact.name));
 if(contact.email)page=page.replaceAll('{{CORREO}}',esc(contact.email));
 fs.writeFileSync(path.join(www,f),page)
}
fs.rmSync(demo,{recursive:true,force:true});
fs.cpSync(www,demo,{recursive:true});
const html=fs.readFileSync(path.join(demo,'index.html'),'utf8'),mark='<script src="vendor/three-r128.js"></script>';
if(!html.includes(mark))throw new Error('No encuentro dónde marcar la demo en index.html');
fs.writeFileSync(path.join(demo,'index.html'),html.replace(mark,'<script>window.ER_DEMO=true</script>\n'+mark));
