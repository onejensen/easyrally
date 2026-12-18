// Política de privacidad, página de borrado y enlaces externos permitidos
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pages=['legal/privacidad.html','legal/privacy.html','legal/borrar-datos.html'];
test('las tres páginas existen y llevan el contacto como marcador',()=>{
 for(const p of pages){const t=read(p);assert.ok(t.includes('{{CORREO}}'),p);assert.ok(t.includes('<html lang='),p)}
});
test('la política en español dice qué se guarda, cuánto tiempo y la edad',()=>{
 const t=read('legal/privacidad.html');
 for(const w of ['12 meses','14 años','clave aleatoria','apodo','país','fantasma','Cloudflare','IP','{{NOMBRE}}'])assert.ok(t.includes(w),w);
});
test('la versión inglesa dice lo mismo',()=>{
 const t=read('legal/privacy.html');
 for(const w of ['12 months','14','random key','nickname','country','ghost','Cloudflare','IP','{{NOMBRE}}'])assert.ok(t.includes(w),w);
});
test('la página de borrado explica las dos vías y el plazo',()=>{
 const t=read('legal/borrar-datos.html');
 for(const w of ['Eliminar perfil','código de piloto','12 meses','12 months'])assert.ok(t.includes(w),w);
});
test('Electron solo abre fuera las direcciones del juego y wa.me',()=>{
 const {isExternalAllowed}=require('../packaging/links.cjs');
 for(const u of ['https://easyrally.sozolabs.es/privacidad','https://easyrally.sozolabs.es/borrar-datos','https://wa.me/?text=x'])assert.equal(isExternalAllowed(u),true,u);
 for(const u of ['http://easyrally.sozolabs.es/','https://easyrally.juanjensenz750.workers.dev/borrar-datos','https://evil.example/','javascript:alert(1)','https://easyrally.sozolabs.es.evil.example/','file:///etc/passwd','nada'])assert.equal(isExternalAllowed(u),false,u);
});
test('el juego enlaza a la privacidad en el perfil y en Ajustes',()=>{
 const html=read('index.html');
 assert.ok((html.match(/data-legal="privacidad"/g)||[]).length>=2);
 assert.ok(read('packaging/desktop.cjs').includes('links.cjs'));
});
test('el build sustituye el contacto en las páginas',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'er-web-')),contact=path.join(tmp,'contact.json');
 fs.writeFileSync(contact,JSON.stringify({name:'Nombre de Ejemplo',email:'contacto@example.com'}));
 execFileSync('node',['web.cjs'],{cwd:path.join(root,'packaging'),env:{...process.env,WEB_OUT:tmp,WEB_CONTACT:contact}});
 for(const out of ['www','www-demo'])for(const f of ['privacidad.html','privacy.html','borrar-datos.html']){
  const t=fs.readFileSync(path.join(tmp,out,f),'utf8');
  assert.ok(!t.includes('{{'),out+'/'+f);assert.ok(t.includes('contacto@example.com'),out+'/'+f)
 }
 fs.rmSync(tmp,{recursive:true,force:true});
});
test('el contacto de la política de privacidad está rellenado',()=>{
 const c=JSON.parse(read('legal/contact.json'));
 assert.ok(c.name&&c.name.trim().length>1,'falta el nombre');
 assert.match(c.email||'',/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i,'falta un correo válido');
});
test('el juego y el Worker usan solo easyrally.sozolabs.es',()=>{
 const html=read('index.html'),own='https://easyrally.sozolabs.es/';
 assert.ok(html.includes(`const SITE='${own}';`),'SITE');
 assert.ok(html.includes(`<meta property="og:url" content="${own}">`),'og:url');
 assert.ok(html.includes(`<meta property="og:image" content="${own}og.jpg">`),'og:image');
 const w=JSON.parse(read('wrangler.jsonc'));
 assert.deepEqual(w.routes,[{pattern:'easyrally.sozolabs.es',custom_domain:true}]);
 assert.equal(w.workers_dev,false);
});
