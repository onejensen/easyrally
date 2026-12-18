// Migración: una base creada por la versión anterior del servidor conserva sus pilotos, sus tiempos y sus fantasmas.
// Uso: bash server/test-migrate.sh (arranca las dos versiones en el puerto 8795).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [phase,dir]=process.argv.slice(2),state=path.join(dir,'migrate-state.json');
async function call(op,body,ok=true){
 const res=await fetch('http://127.0.0.1:8795/api/v1/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const value=await res.json();assert.equal(res.ok,ok,op+' '+value.error);return value
}
const key=()=>crypto.randomUUID().replaceAll('-','').repeat(2);
const {quickRun}=require('./race-helpers.cjs');
(async()=>{
 if(phase==='old'){
  const a={key:key(),alias:'Prueba0',country:'ES'},b={key:key(),alias:'Cabron_9',country:'MX'};
  a.id=(await call('profile',a)).id;b.id=(await call('profile',b)).id;
  // una carrera real de a, con su fantasma
  const opts={key:a.key,stage:'fin',mode:'Sport',car:'trueno'},{ticket}=await call('start',opts),run={...opts,ticket,...quickRun('fin','trueno')};
  await new Promise(r=>setTimeout(r,run.ms-1000));
  await call('finish',run);
  fs.writeFileSync(state,JSON.stringify({a,b,run:{ms:run.ms,trace:run.trace}}));
  console.log('old OK');return
 }
 const {a,b,run}=JSON.parse(fs.readFileSync(state,'utf8'));
 const {pilots}=await call('friends',{ids:[a.id,b.id]});
 assert.deepEqual(pilots.sort((x,y)=>x.id<y.id?-1:1),[{id:a.id,alias:'Prueba0',country:'ES'},{id:b.id,alias:'Piloto',country:'MX'}].sort((x,y)=>x.id<y.id?-1:1));
 const view={key:a.key,stage:'fin',mode:'Sport',car:'',country:'',friends:null};
 assert.equal((await call('board',view)).mine.ms,run.ms,'el tiempo sigue en el tramo');
 assert.equal((await call('board',{...view,stage:'league'})).mine.stages,1,'y cuenta en la liga');
 assert.deepEqual((await call('ghost',{stage:'fin',mode:'Sport',car:'trueno',rival:a.id})).trace,run.trace,'el fantasma sigue');
 assert.equal((await call('profile',{key:a.key,alias:'Prueba0',country:'ES'})).id,a.id);
 console.log('PASS migrate')
})().catch(e=>{console.error(e);process.exit(1)})
