// Pruebas del servidor para el público. Solo contra wrangler dev local con base nueva:
// npx wrangler@4.172.1 dev --local --ip 127.0.0.1 --port 8794 --persist-to "$(mktemp -d)" --var DEV_TOOLS:1 --var ADMIN_KEY:test-admin
// Uso: node server/test-public.cjs [bloque ...]   (sin bloques, todos)
const assert=require('node:assert/strict');
require('../routes.js');
const {stages,genPath,day,daily}=RallyRoutes;
const BASE='http://127.0.0.1:8794/api/v1/',ADMIN='test-admin';
let CLIENT='t';
async function call(op,body,ok=true,client=CLIENT){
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
const idOf=k=>require('node:crypto').createHash('sha256').update(k).digest('hex').slice(0,12).toUpperCase();
const thisMonth=()=>new Date().toISOString().slice(0,7);
const monthsAgo=n=>{const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-n);return d.toISOString().slice(0,7)};
const prevMonth=()=>monthsAgo(1);
const DAY=86400000;
function trace(st,ms){
 const p=genPath(st),xs=p.map(c=>c[0]),zs=p.map(c=>c[1]),cx=(Math.max(...xs)+Math.min(...xs))/2,cz=(Math.max(...zs)+Math.min(...zs))/2;
 const a=[];
 for(let t=0;t<=ms;t+=100){
  const k=10+(p.length-26)*t/ms,i=Math.floor(k);
  const pos=(n,c)=>Math.round((p[i][n]+(p[i+1][n]-p[i][n])*(k-i)-c)*10);
  a.push(pos(0,cx),0,pos(1,cz),0)
 }
 return a
}
// Carrera válida lo más corta posible en un tramo: devuelve lo necesario para start y finish
function quickRun(stageId,car){
 const st=stages.find(s=>s.id===stageId),max={trueno:52}[car]*1.5*1.25;
 const ms=Math.ceil(st.len*900/max/1000)*1000+3000;
 return {ms,sp:[Math.round(ms/3),Math.round(2*ms/3)],trace:trace(st,ms)}
}
// Datos con empates, dos meses, tres coches, tres países y un apodo oculto
function dataset(){
 const keys=Array.from({length:12},key),ids=keys.map(idOf),countries=['ES','IT','FI'],cars=['trueno','furia','granizo'];
 const pilots=ids.map((id,i)=>({id,alias:'Piloto'+(i+1)+'x',country:countries[i%3],hidden:i===4}));
 const scores=[];
 ids.forEach((id,i)=>{
  ['fin','fin2'].forEach((stage,si)=>['Sport','Pro'].forEach((mode,mi)=>cars.forEach((car,c)=>{
   if((i+c)%3===0)return;
   const ms=60000+((i*37+c*11+si*5+mi*3)%9)*1000;
   const month=i===11?prevMonth():(i+c)%2?thisMonth():prevMonth();
   scores.push({id,stage,car,mode,month,ms});
   if(i%4===1&&month!==thisMonth())scores.push({id,stage,car,mode,month:thisMonth(),ms:ms+2000})
  })))
 });
 return {keys,ids,pilots,scores}
}
const blocks={
 async memoria(){
  const D=dataset();await seed({pilots:D.pilots,scores:D.scores});
  let n=0;
  const same=async body=>{
   const c='m'+(n++),mem=await call('board',body,true,c),sql=await call('board',{...body,legacy:true},true,c);
   assert.deepEqual(mem,sql,JSON.stringify(body));return mem
  };
  for(const stage of ['fin','fin2','league'])for(const mode of ['Sport','Pro'])for(const car of ['','trueno'])
   for(const country of ['','ES'])for(const friends of [null,[D.ids[2],D.ids[6]]])for(const k of [undefined,D.keys[0]]){
    if(friends&&!k)continue;
    await same({stage,mode,car,country,friends,key:k})
   }
  // la liga solo cuenta el mes actual: el piloto 12 solo tiene marcas del mes pasado
  const league=await same({stage:'league',mode:'Sport',car:'',country:'',friends:null,key:D.keys[0]});
  assert.ok(!league.rows.some(r=>r.id===D.ids[11]),'liga sin el mes pasado');
  assert.ok((await same({stage:'fin',mode:'Sport',car:'',country:'',friends:null})).rows.some(r=>r.alias==='Piloto'),'apodo oculto');
  // tops: lo mismo que board sin filtros, recortado a 8
  const t=await call('tops',{mode:'Sport',stages:['fin','fin2'],key:D.keys[0]});
  for(const stage of ['fin','fin2']){
   const b=await call('board',{stage,mode:'Sport',car:'',country:'',friends:null,key:D.keys[0]});
   assert.deepEqual(t.tops[stage],{rows:b.rows.slice(0,8),mine:b.mine},'tops '+stage)
  }
  // en caliente no se lee ninguna fila
  const body={stage:'fin',mode:'Sport',car:'',country:'',friends:null,key:D.keys[0]};
  await call('board',body);await stats();await call('board',body);await call('board',{...body,stage:'league'});
  await call('tops',{mode:'Sport',stages:['fin','fin2'],key:D.keys[0]});
  assert.equal((await stats()).rowsRead,0,'lecturas en caliente');
  // un cambio de apodo se ve en la siguiente vista
  await call('profile',{key:D.keys[0],alias:'Renombrado',country:'IT'});
  assert.equal((await same(body)).mine.alias,'Renombrado');
  // dos carreras reales: una con las listas cargadas y otra con la memoria vacía
  const runners=[];
  for(const n of [0,1]){
   const k=key();await call('profile',{key:k,alias:'Corredor'+n,country:'FI'});
   const opts={key:k,stage:'fin',mode:'Sport',car:'trueno'},{ticket}=await call('start',opts);
   runners.push({id:idOf(k),run:{...opts,ticket,...quickRun('fin','trueno')}})
  }
  await new Promise(r=>setTimeout(r,runners[0].run.ms-1000));
  await call('board',body);
  const f0=await call('finish',runners[0].run);
  const after=await same({...body,key:runners[0].run.key});
  assert.equal(after.mine.ms,runners[0].run.ms);assert.equal(after.mine.pos,f0.world.pos);
  assert.ok((await same({...body,stage:'league',key:runners[0].run.key})).mine,'carrera en la liga');
  await seed({});
  await call('finish',runners[1].run);
  assert.equal((await same({...body,key:runners[1].run.key})).mine.ms,runners[1].run.ms);
 },
 async limpieza(){
  const now=Date.now(),[ka,kb]=[key(),key()],[A,B]=[ka,kb].map(idOf);
  const old='d'+day(new Date(now-5*DAY)),today=daily(day(new Date(now))).id;
  const row=(stage,month,ms)=>({id:B,stage,car:'trueno',mode:'Sport',month,ms,trace:[ms]});
  await seed({wipe:true,
   pilots:[{id:A,alias:'Dormido',country:'ES',seen:now-400*DAY,created:now-500*DAY},{id:B,alias:'Activo',country:'FI',seen:now-3*DAY,created:now-90*DAY}],
   scores:[{id:A,stage:'fin',car:'trueno',mode:'Sport',month:thisMonth(),ms:70000},
    row('fin',monthsAgo(3),80000),row('fin',monthsAgo(2),78000),row('fin',monthsAgo(1),79000),row('fin',thisMonth(),82000),
    row(old,thisMonth(),90000),row(today,thisMonth(),91000)]});
  // la actividad se escribe una vez por día y piloto
  await stats();await call('board',{stage:'fin',mode:'Sport',car:'',country:'',friends:null,key:kb});
  assert.ok((await stats()).rowsWritten>0,'primera vista del día escribe seen');
  await call('board',{stage:'fin',mode:'Sport',car:'',country:'',friends:null,key:kb});
  assert.equal((await stats()).rowsWritten,0,'segunda vista del día no escribe');
  const r=await admin('cleanup',{now});
  assert.deepEqual(r,{starts:0,pilots:1,daily:1,collapsed:2});
  assert.deepEqual((await call('friends',{ids:[A,B]})).pilots.map(p=>p.id),[B],'el inactivo desaparece');
  const fin=await call('board',{stage:'fin',mode:'Sport',car:'',country:'',friends:null,key:kb});
  assert.deepEqual(fin.rows.map(x=>[x.id,x.ms]),[[B,78000]],'queda el mejor de los meses pasados');
  assert.deepEqual((await call('ghost',{stage:'fin',mode:'Sport',car:'trueno',rival:B})).trace,[78000]);
  const league=await call('board',{stage:'league',mode:'Sport',car:'',country:'',friends:null,key:kb});
  assert.equal(league.mine.stages,1,'la fila del mes actual sigue');
  assert.equal((await call('board',{stage:today,mode:'Sport',car:'',country:'',friends:null,key:kb})).mine.ms,91000,'el reto de hoy sigue');
 },
 async limite(){
  for(let i=0;i<10;i++)await call('profile',{key:key(),alias:'Limite'+i,country:'ES'},true,'rl1');
  const r=await call('profile',{key:key(),alias:'Limite10',country:'ES'},429,'rl1');
  assert.equal(r.error,'Demasiadas peticiones. Espera un momento.');
  await call('board',{stage:'fin',mode:'Sport',car:'',country:'',friends:null},true,'rl2');
 },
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
  CLIENT=name;await fn();console.log('PASS '+name)
 }
})().catch(e=>{console.error(e);process.exit(1)})
