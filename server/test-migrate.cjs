// Migración: una base creada por la versión anterior del servidor conserva sus pilotos.
// Uso: bash server/test-migrate.sh (arranca las dos versiones en el puerto 8795).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [phase,dir]=process.argv.slice(2),state=path.join(dir,'migrate-state.json');
async function call(op,body,ok=true){
 const res=await fetch('http://127.0.0.1:8795/api/v1/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const value=await res.json();assert.equal(res.ok,ok,op+' '+value.error);return value
}
const key=()=>crypto.randomUUID().replaceAll('-','').repeat(2);
(async()=>{
 if(phase==='old'){
  const a={key:key(),alias:'Prueba0',country:'ES'},b={key:key(),alias:'Cabron_9',country:'MX'};
  a.id=(await call('profile',a)).id;b.id=(await call('profile',b)).id;
  fs.writeFileSync(state,JSON.stringify({a,b}));
  console.log('old OK');return
 }
 const {a,b}=JSON.parse(fs.readFileSync(state,'utf8'));
 const {pilots}=await call('friends',{ids:[a.id,b.id]});
 assert.deepEqual(pilots.sort((x,y)=>x.id<y.id?-1:1),[{id:a.id,alias:'Prueba0',country:'ES'},{id:b.id,alias:'Piloto',country:'MX'}].sort((x,y)=>x.id<y.id?-1:1));
 assert.equal((await call('profile',{key:a.key,alias:'Prueba0',country:'ES'})).id,a.id);
 console.log('PASS migrate')
})().catch(e=>{console.error(e);process.exit(1)})
