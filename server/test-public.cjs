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
const {trace,quickRun}=require('./race-helpers.cjs');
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
  // repetir la limpieza el mismo mes no compacta nada; al mes siguiente se compacta el mes que acaba de terminar, una sola vez
  assert.deepEqual(await admin('cleanup',{now}),{starts:0,pilots:0,daily:0,collapsed:0});
  const d=new Date(now),next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,4,3);
  assert.deepEqual(await admin('cleanup',{now:next}),{starts:0,pilots:0,daily:1,collapsed:1},'mes siguiente');
  assert.deepEqual(await admin('cleanup',{now:next}),{starts:0,pilots:0,daily:0,collapsed:0},'mes siguiente, otra vez');
  assert.deepEqual((await call('board',{stage:'fin',mode:'Sport',car:'',country:'',friends:null,key:kb})).rows.map(x=>[x.id,x.ms]),[[B,78000]]);
 },
 async alarma(){
  // si la limpieza falla, la alarma se programa igual para las 03:00 UTC siguientes
  const r=await admin('alarm',{fail:true});
  const d=new Date(),t=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),3);
  assert.equal(r.ok,false,'la limpieza falló');
  assert.ok(r.next===t||r.next===t+DAY,'siguiente alarma: '+r.next);
  assert.ok(r.next>Date.now(),'en el futuro');
 },
 async limite(){
  for(let i=0;i<10;i++)await call('profile',{key:key(),alias:'Limite'+i,country:'ES'},true,'rl1');
  const r=await call('profile',{key:key(),alias:'Limite10',country:'ES'},429,'rl1');
  assert.equal(r.error,'Demasiadas peticiones. Espera un momento.');
  await call('board',{stage:'fin',mode:'Sport',car:'',country:'',friends:null},true,'rl2');
 },
 async denuncias(){
  const now=Date.now(),ks=Array.from({length:6},key),[kt,kn,k1,k2,k3,ko]=ks,[T,N,R1,R2,R3]=ks.map(idOf);
  const view={stage:'fin',mode:'Sport',car:'',country:'',friends:null};
  const row=(id,ms)=>({id,stage:'fin',car:'trueno',mode:'Sport',month:thisMonth(),ms});
  const veteran=(id,i)=>({id,alias:'Testigo'+i,country:'ES',created:now-2*DAY});
  await seed({pilots:[{id:T,alias:'Objetivo1',country:'IT',created:now-30*DAY},veteran(R1,1),veteran(R2,2),veteran(R3,3)],
   scores:[row(T,61000),row(R1,62000),row(R2,63000),row(R3,64000)]});
  const aliasOf=async()=>(await call('board',view,true,'den-v')).rows.find(r=>r.id===T)?.alias;
  const reports=async()=>(await admin('list')).pilots.find(p=>p.id===T)?.reports||0;
  const report=(k,target,ok=true)=>call('report',{key:k,target},ok,'den-'+k.slice(0,6));
  // errores
  assert.equal((await report(ko,T,false)).error,'Activa tu perfil online para denunciar.');
  await report(k1,R1,false);
  await report(k1,'ABCDEF123456',false);
  // un perfil recién creado y sin carreras no cuenta
  await call('profile',{key:kn,alias:'Nuevo1',country:'ES'},true,'den-n');
  assert.deepEqual(await report(kn,T),{ok:true});
  assert.equal(await reports(),0,'denuncia de un perfil nuevo');
  // la misma persona cuenta una vez
  await report(k1,T);await report(k1,T);
  assert.equal(await reports(),1,'una por denunciante');
  assert.equal(await aliasOf(),'Objetivo1');
  // con tres denunciantes se oculta en todas las salidas
  await report(k2,T);await report(k3,T);
  assert.equal(await aliasOf(),'Piloto','board');
  assert.equal((await call('tops',{mode:'Sport',stages:['fin']},true,'den-v')).tops.fin.rows.find(r=>r.id===T).alias,'Piloto','tops');
  assert.equal((await call('friends',{ids:[T]},true,'den-v')).pilots[0].alias,'Piloto','friends');
  const listed=(await admin('list')).pilots.find(p=>p.id===T);
  assert.deepEqual([listed.alias,listed.reports,listed.hidden,listed.banned],['Objetivo1',3,1,0]);
  // un apodo nuevo y limpio borra las denuncias
  await call('profile',{key:kt,alias:'Limpio1',country:'IT'},true,'den-t');
  assert.equal(await aliasOf(),'Limpio1');
  assert.equal(await reports(),0);
  // volver al apodo ocultado, o a una variante suya, no lo destapa
  await call('profile',{key:kt,alias:'Objetivo_1',country:'IT'},true,'den-t');
  assert.equal(await aliasOf(),'Piloto','vuelta al apodo ocultado');
  await call('profile',{key:kt,alias:'Limpio1',country:'IT'},true,'den-t');
  assert.equal(await aliasOf(),'Limpio1');
  // veto
  await admin('ban',{id:T});
  assert.equal(await aliasOf(),'Piloto','vetado');
  assert.equal((await call('profile',{key:kt,alias:'Otro1',country:'IT'},false,'den-t')).error,'Tu perfil online está bloqueado. Tus tiempos se guardan solo en este dispositivo.');
  await admin('show',{id:T});
  assert.equal(await aliasOf(),'Limpio1','show lo devuelve');
  await call('profile',{key:kt,alias:'Limpio2',country:'IT'},true,'den-t');
  await admin('hide',{id:T});
  assert.equal(await aliasOf(),'Piloto','hide');
  await admin('delete',{id:T});
  assert.equal(await aliasOf(),undefined,'delete');
  assert.ok(!(await admin('list')).pilots.some(p=>p.id===T));
 },
 async cupo(){
  // como mucho 5 denuncias cuentan por denunciante y día: un veterano no puede ocultar a medio mundo
  const now=Date.now(),kr=key(),R=idOf(kr),targets=Array.from({length:6},()=>idOf(key()));
  await seed({pilots:[{id:R,alias:'Vigilante',country:'ES',created:now-2*DAY},...targets.map((id,i)=>({id,alias:'Diana'+i,country:'IT',created:now-2*DAY}))],
   scores:[{id:R,stage:'fin',car:'trueno',mode:'Sport',month:thisMonth(),ms:65000}]});
  for(const t of targets)assert.deepEqual(await call('report',{key:kr,target:t}),{ok:true});
  const counted=(await admin('list')).pilots.filter(p=>targets.includes(p.id)&&p.reports>0).map(p=>p.id);
  assert.deepEqual(counted.sort(),targets.slice(0,5).sort(),'cuentan las 5 primeras');
 },
 async caducado(){
  // un reto diario de ayer o un tramo desconocido no tumban el panel entero
  const r=await call('tops',{mode:'Sport',stages:['fin','d19990101','zzz']});
  assert.ok(r.tops.fin,'fin');assert.equal(r.tops.d19990101,undefined);assert.equal(r.tops.zzz,undefined);
  await call('tops',{mode:'Sport',stages:[5]},false);
  await call('tops',{mode:'Rally',stages:['fin']},false);
 },
 async lecturas(){
  // las lecturas de la limpieza y del arranque no crecen con el tamaño de la base
  const now=Date.now(),ids=Array.from({length:300},(_,i)=>i.toString(16).padStart(12,'0').toUpperCase());
  const row=(id,month,ms)=>({id,stage:'fin',car:'trueno',mode:'Sport',month,ms});
  await seed({wipe:true,pilots:ids.map((id,i)=>({id,alias:'Lector'+i,country:'ES',seen:now})),
   scores:ids.flatMap(id=>[row(id,thisMonth(),70000),row(id,prevMonth(),71000),row(id,monthsAgo(2),72000)])});
  assert.equal((await admin('cleanup',{now})).collapsed,300,'la primera limpieza del mes compacta');
  await stats();
  assert.deepEqual(await admin('cleanup',{now}),{starts:0,pilots:0,daily:0,collapsed:0});
  const clean=(await stats()).rowsRead;
  assert.ok(clean<30,'limpieza sin nada que borrar leyó '+clean);
  await admin('migrate');
  const boot=(await stats()).rowsRead;
  assert.ok(boot<30,'migración ya aplicada leyó '+boot);
 },
 async cota(){
  // con un tope pequeño, las listas viejas salen de memoria y las respuestas no cambian
  const D=dataset();await seed({wipe:true,pilots:D.pilots,scores:D.scores});
  await admin('memcap',{entries:30});
  let n=0,most=0;
  for(const stage of ['fin','fin2'])for(const mode of ['Sport','Pro'])for(const car of ['','trueno']){
   const body={stage,mode,car,country:'',friends:null,key:D.keys[0]},c='c'+(n++);
   assert.deepEqual(await call('board',body,true,c),await call('board',{...body,legacy:true},true,c),JSON.stringify(body));
   most=Math.max(most,(await stats()).entries)
  }
  await call('tops',{mode:'Pro',stages:['fin','fin2']},true,'c-t');
  most=Math.max(most,(await stats()).entries);
  assert.ok(most<=30,'entradas en memoria: '+most);
  await admin('memcap',{entries:200000});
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
