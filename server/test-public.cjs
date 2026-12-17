// Pruebas del servidor para el público. Solo contra wrangler dev local con base nueva:
// npx wrangler@4.172.1 dev --local --ip 127.0.0.1 --port 8794 --persist-to "$(mktemp -d)" --var DEV_TOOLS:1 --var ADMIN_KEY:test-admin
// Uso: node server/test-public.cjs [bloque ...]   (sin bloques, todos)
const assert=require('node:assert/strict');
require('../routes.js');
const {stages,genPath,day,daily}=RallyRoutes;
const BASE='http://127.0.0.1:8794/api/v1/',ADMIN='test-admin';
async function call(op,body,ok=true,client='t'){
 const res=await fetch(BASE+op,{method:'POST',headers:{'Content-Type':'application/json','X-Test-Client':client},body:JSON.stringify(body)});
 const value=await res.json();
 if(ok===true||ok===false)assert.equal(res.ok,ok,op+' '+res.status+' '+value.error);
 else assert.equal(res.status,ok,op+' '+value.error);
 return value
}
const admin=(action,data={})=>call('admin',{admin:ADMIN,action,...data});
const seed=data=>admin('seed',data);
const stats=()=>admin('stats');
const key=()=>crypto.randomUUID().replaceAll('-','').repeat(2);
const blocks={
 async filtro(){
  const r=await call('profile',{key:key(),alias:'Cabron_9',country:'ES'},false);
  assert.equal(r.error,'Ese apodo no está permitido. Elige otro.');
  await call('profile',{key:key(),alias:'Prueba0',country:'ES'});
 }
};
(async()=>{
 const pick=process.argv.slice(2);
 for(const [name,fn] of Object.entries(blocks)){
  if(pick.length&&!pick.includes(name))continue;
  await fn();console.log('PASS '+name)
 }
})().catch(e=>{console.error(e);process.exit(1)})
