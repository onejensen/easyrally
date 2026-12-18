import {DurableObject} from 'cloudflare:workers';
import '../routes.js';
import {offensive,normalize,HIDDEN_ALIAS} from './moderation.mjs';
const {day,stages,daily,genPath}=globalThis.RallyRoutes;
const cars={chispa:45,trueno:52,clasico:56,furia:61,halcon:58,pulga:46,lince:56,bisonte:57,ciclon:57,cometa:54,relampago:58,granizo:55};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(data,status=200)=>Response.json(data,{headers:cors,status});
const bad=(msg='Datos no válidos')=>reply({error:msg},400);
const country=c=>typeof c==='string'&&/^[A-Z]{2}$/.test(c);
const code=id=>typeof id==='string'&&/^[A-F0-9]{12}$/.test(id);
// Límite por conexión. Sin el binding (p. ej. otro entorno) no se limita.
const WRITES=['profile','report','remove'];
async function overLimit(req,env){
 if(!env.API_LIMIT)return false;
 let key=req.headers.get('CF-Connecting-IP')||'local';
 if(env.DEV_TOOLS==='1')key+='|'+(req.headers.get('X-Test-Client')||'');
 const op=new URL(req.url).pathname.split('/').pop();
 if(WRITES.includes(op)&&env.WRITE_LIMIT&&!(await env.WRITE_LIMIT.limit({key})).success)return true;
 return !(await env.API_LIMIT.limit({key})).success
}
export default {
 async fetch(req,env){
  if(req.method==='OPTIONS')return new Response(null,{headers:cors});
  if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return bad();
  if(Number(req.headers.get('Content-Length'))>320000)return bad();
  if(await overLimit(req,env))return reply({error:'Demasiadas peticiones. Espera un momento.'},429);
  if(new URL(req.url).pathname==='/api/v1/country')return reply({country:req.cf?.country||null});
  return env.RANKS.getByName('rally-v1').fetch(req)
 }
};
// Controles de plausibilidad. No sustituyen una simulación autoritativa.
function validRun(st,car,{ms,sp,trace},elapsed){
 const max=cars[car]*1.5*1.25;
 if(!Number.isInteger(ms)||ms<st.len*850/max||ms>900000||elapsed+1800<ms||elapsed>1800000)return false;
 if(!Array.isArray(sp)||sp.length!==2||!sp.every(Number.isInteger)||
    Math.min(sp[0],sp[1]-sp[0],ms-sp[1])<st.len*250/max)return false;
 if(!Array.isArray(trace)||trace.length%4||Math.abs(trace.length/4-ms/100)>2||
    !trace.every(n=>Number.isInteger(n)&&Math.abs(n)<100000))return false;
 const path=genPath(st),xs=path.map(p=>p[0]),zs=path.map(p=>p[1]);
 const x0=(Math.min(...xs)+Math.max(...xs))/2,z0=(Math.min(...zs)+Math.max(...zs))/2;
 let j=10,px,pz;
 for(let i=0;i<trace.length;i+=4){
  const x=trace[i]/10+x0,z=trace[i+2]/10+z0;
  if(i&&Math.hypot(x-px,z-pz)>max*.16+2)return false;
  px=x;pz=z;
  if(!i&&Math.hypot(x-path[10][0],z-path[10][1])>16)return false;
  // El trazado se muestrea cada 6 m. Comprobar el orden incluso en horquillas.
  let nearest=j,dist=Infinity;
  for(let k=Math.max(0,j-4);k<Math.min(path.length,j+6);k++){
   const d=(path[k][0]-x)**2+(path[k][1]-z)**2;
   if(d<dist){dist=d;nearest=k}
  }
  j=nearest;
  if(dist>100**2)return false;
  for(let m=0;m<2;m++)if(Math.abs(i*25-sp[m])<=50&&Math.abs(j-(12+(path.length-28)*(m+1)/3))>18)return false
 }
 return Math.abs(j-(path.length-16))<=5
}
export class RallyBoard extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);this.sql=ctx.storage.sql;
  this.sql.exec(`CREATE TABLE IF NOT EXISTS pilots(id TEXT PRIMARY KEY,alias TEXT,country TEXT);
   CREATE TABLE IF NOT EXISTS starts(id TEXT PRIMARY KEY,ticket TEXT,stage TEXT,car TEXT,mode TEXT,ts INTEGER);
   CREATE TABLE IF NOT EXISTS scores(id TEXT,stage TEXT,car TEXT,mode TEXT,month TEXT,ms INTEGER,trace TEXT,
    PRIMARY KEY(id,stage,car,mode,month));
   CREATE INDEX IF NOT EXISTS expiry ON starts(ts);
   CREATE INDEX IF NOT EXISTS times ON scores(mode,stage,ms);`);
  this.stats={rowsRead:0,rowsWritten:0};
  // tope de entradas (piloto, coche) en las listas de tramo: unos 50 MB de los 128 del objeto
  this.maxEntries=Number(env?.MEM_ENTRIES)||200000;
  this.migrate(Date.now());
  this.reset();
  this.seenDay=0;this.seenIds=new Set();
  ctx.blockConcurrencyWhile(async()=>{if(await ctx.storage.getAlarm()==null)await ctx.storage.setAlarm(RallyBoard.next3(Date.now()))})
 }
 // ---------- mantenimiento ----------
 static next3(now){const d=new Date(now),t=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),3);return t>now?t:t+86400000}
 // Limpieza diaria. Si falla, se registra y la siguiente queda programada igual: lo que no se borró hoy se borra mañana.
 async alarm(){
  let ok=true;
  try{this.cleanup(Date.now())}
  catch(e){ok=false;console.error('Limpieza fallida, se repite mañana:',e?.message)}
  finally{await this.ctx.storage.setAlarm(RallyBoard.next3(Date.now()))}
  return ok
 }
 // Actividad: seen se escribe como mucho una vez por día UTC y piloto
 touch(id,now){
  const d=day(new Date(now));
  if(d!==this.seenDay){this.seenDay=d;this.seenIds.clear()}
  if(this.seenIds.has(id))return;
  this.seenIds.add(id);
  this.q('UPDATE pilots SET seen=? WHERE id=?',now,id)
 }
 // Apodo ocultado: se recuerda normalizado para que volver a él (o a una variante) no lo destape
 hideName(id){
  const p=this.q('SELECT alias FROM pilots WHERE id=?',id)[0];
  if(p)this.q('INSERT OR IGNORE INTO hidden_names VALUES(?,?)',id,normalize(p.alias))
 }
 erase(id){
  for(const t of ['pilots','starts','scores','hidden_names'])this.q('DELETE FROM '+t+' WHERE id=?',id);
  this.q('DELETE FROM reports WHERE target=? OR reporter=?',id,id)
 }
 cleanup(now){
  if(this.failCleanup){this.failCleanup=false;throw Error('fallo de prueba')}
  const count=(s,...args)=>this.q(s+' RETURNING 1',...args).length;
  const out={};
  this.ctx.storage.transactionSync(()=>{
   out.starts=count('DELETE FROM starts WHERE ts<?',now-1800000);
   const idle=now-365*86400000,gone='(SELECT id FROM pilots WHERE seen<?)';
   this.q('DELETE FROM scores WHERE id IN '+gone,idle);
   this.q('DELETE FROM starts WHERE id IN '+gone,idle);
   this.q('DELETE FROM reports WHERE target IN '+gone+' OR reporter IN '+gone,idle,idle);
   this.q('DELETE FROM hidden_names WHERE id IN '+gone,idle);
   out.pilots=count('DELETE FROM pilots WHERE seen<?',idle);
   // retos diarios: el rango sobre (mode, stage) usa el índice times en vez de recorrer la tabla
   out.daily=count("DELETE FROM scores WHERE mode IN ('Arcade','Sport','Pro') AND stage>='d0' AND stage<? AND stage GLOB 'd[0-9]*'",'d'+day(new Date(now-2*86400000)));
   // Meses pasados: por coche, tramo y modo queda el mejor tiempo (en empate, el del mes más antiguo).
   // Solo aparecen duplicados al cambiar de mes, así que se compacta una vez por mes.
   const month=new Date(now).toISOString().slice(0,7);
   out.collapsed=0;
   if(this.q("SELECT v FROM meta WHERE k='collapsed'")[0]?.v!==month){
    out.collapsed=count(`DELETE FROM scores WHERE month<?1 AND EXISTS(SELECT 1 FROM scores o
     WHERE o.id=scores.id AND o.stage=scores.stage AND o.car=scores.car AND o.mode=scores.mode AND o.month<?1
     AND (o.ms<scores.ms OR (o.ms=scores.ms AND o.month<scores.month)))`,month);
    this.q("INSERT OR REPLACE INTO meta VALUES('collapsed',?)",month)
   }
  });
  this.reset();
  return out
 }
 // ---------- memoria ----------
 // Clasificaciones servidas desde memoria: la base solo se lee al cargar una lista.
 reset(){this.pilots=null;this.lists=new Map();this.listSize=new Map();this.listEntries=0;this.league=new Map();this.leagueCache=new Map()}
 sizeList(k,d){this.listSize.set(k,(this.listSize.get(k)||0)+d);this.listEntries+=d}
 dropList(k){this.listEntries-=this.listSize.get(k)||0;this.listSize.delete(k);this.lists.delete(k)}
 pilotMap(){
  if(!this.pilots){
   this.pilots=new Map();
   for(const p of this.q('SELECT id,alias,country,hidden,banned FROM pilots'))this.pilots.set(p.id,{alias:p.alias,country:p.country,hidden:p.hidden,banned:p.banned})
  }
  return this.pilots
 }
 // Mejor tiempo de cada piloto con cada coche, en cualquier mes: Map id → Map coche → ms
 stageList(mode,stage){
  const k=mode+'|'+stage;let l=this.lists.get(k);
  if(l){this.lists.delete(k);this.lists.set(k,l);return l}
  l=new Map();
  const rows=this.q('SELECT id,car,min(ms) ms FROM scores WHERE mode=? AND stage=? GROUP BY id,car',mode,stage);
  for(const r of rows){
   if(!l.has(r.id))l.set(r.id,new Map());l.get(r.id).set(r.car,r.ms)
  }
  this.lists.set(k,l);this.sizeList(k,rows.length);
  // se descargan las listas usadas hace más tiempo; la recién cargada se queda
  while(this.listEntries>this.maxEntries&&this.lists.size>1)this.dropList(this.lists.keys().next().value);
  return l
 }
 // Liga del mes: Map id → Map tramo → Map coche → ms, solo tramos de 3 letras
 leagueList(mode,month){
  let l=this.league.get(mode);
  if(l&&l.month===month)return l;
  l={month,data:new Map()};
  for(const r of this.q('SELECT id,stage,car,min(ms) ms FROM scores WHERE mode=? AND month=? AND length(stage)=3 GROUP BY id,stage,car',mode,month)){
   if(!l.data.has(r.id))l.data.set(r.id,new Map());const st=l.data.get(r.id);
   if(!st.has(r.stage))st.set(r.stage,new Map());st.get(r.stage).set(r.car,r.ms)
  }
  this.league.set(mode,l);this.leagueCache.clear();
  return l
 }
 // Una carrera validada entra en las listas que ya estén cargadas
 noteRun(id,stage,car,mode,month,ms){
  const better=(m,c)=>{const o=m.get(c);if(o==null||ms<o)m.set(c,ms)};
  const k=mode+'|'+stage,l=this.lists.get(k);
  if(l){if(!l.has(id))l.set(id,new Map());const cars=l.get(id);if(!cars.has(car))this.sizeList(k,1);better(cars,car)}
  const g=this.league.get(mode);
  if(g&&g.month===month&&stage.length===3){
   if(!g.data.has(id))g.data.set(id,new Map());const st=g.data.get(id);
   if(!st.has(stage))st.set(stage,new Map());better(st.get(stage),car)
  }
  this.leagueCache.clear()
 }
 refreshPilot(id){this.notePilot(id,this.q('SELECT alias,country,hidden,banned FROM pilots WHERE id=?',id)[0]||null)}
 notePilot(id,p){
  if(this.pilots){if(p)this.pilots.set(id,p);else this.pilots.delete(id)}
  if(!p){for(const [k,l] of this.lists){const cars=l.get(id);if(cars){this.sizeList(k,-cars.size);l.delete(id)}}for(const g of this.league.values())g.data.delete(id)}
  this.leagueCache.clear()
 }
 // Mejor tiempo de una entrada de coches (con filtro de coche o el mejor, desempate por nombre del coche)
 static pick(cars,car){
  if(car){const ms=cars.get(car);return ms==null?null:{car,ms}}
  let best=null;for(const [c,ms] of cars)if(!best||ms<best.ms||(ms===best.ms&&c<best.car))best={car:c,ms};
  return best
 }
 // Mismo orden que rank(), count() y lag() de SQL: por la clave y luego por id
 static rank(entries,key,desc){
  const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  entries.sort((a,b)=>(desc?b[key]-a[key]:a[key]-b[key])||byId(a,b));
  let pos=0;
  entries.forEach((e,i)=>{if(!i||e[key]!==entries[i-1][key])pos=i+1;e.pos=pos;e.total=entries.length;e.prev=i?entries[i-1][key]:null});
  return entries
 }
 boardMem({id,stage,mode,car,country,month,friends}){
  const pilots=this.pilotMap(),fr=friends?new Set([id,...friends]):null,keep=(pid,p)=>p&&(!country||p.country===country)&&(!fr||fr.has(pid));
  let ranked;
  if(stage==='league'){
   const ck=mode+'|'+(car||'')+'|'+(country||''),cached=!fr&&this.leagueCache.get(ck),g=this.leagueList(mode,month);
   if(cached&&cached.month===month)ranked=cached.ranked;
   else{
    const per=new Map(),leader=new Map();
    for(const [pid,sts] of g.data){
     const p=pilots.get(pid);if(!keep(pid,p))continue;
     for(const [st,cars] of sts){
      const b=RallyBoard.pick(cars,car);if(!b)continue;
      if(!per.has(pid))per.set(pid,[]);per.get(pid).push([st,b.ms]);
      if(!leader.has(st)||b.ms<leader.get(st))leader.set(st,b.ms)
     }
    }
    const entries=[];
    for(const [pid,list] of per){
     const p=pilots.get(pid);
     entries.push({id:pid,alias:this.alias(p),country:p.country,points:list.reduce((s,[st,ms])=>s+Math.round(1000*leader.get(st)/ms),0),stages:list.length})
    }
    ranked=RallyBoard.rank(entries,'points',true);
    if(!fr)this.leagueCache.set(ck,{month,ranked})
   }
  }else{
   const entries=[];
   for(const [pid,cars] of this.stageList(mode,stage)){
    const p=pilots.get(pid);if(!keep(pid,p))continue;
    const b=RallyBoard.pick(cars,car);if(!b)continue;
    entries.push({id:pid,alias:this.alias(p),country:p.country,car:b.car,ms:b.ms})
   }
   ranked=RallyBoard.rank(entries,'ms',false)
  }
  const rows=ranked.filter((r,i)=>i<50||r.id===id).map(r=>({...r}));
  return {rows,mine:rows.find(r=>r.id===id)||null,month}
 }
 // Posiciones tras una carrera, desde la lista del tramo
 placeMem(id,stage,car,mode,country){
  const pilots=this.pilotMap(),l=this.stageList(mode,stage),me=l.get(id);
  const t=RallyBoard.pick(me,'').ms,vehicle=me.get(car);
  let world=1,national=1,carRank=1,prev=null;
  for(const [pid,cars] of l){
   const p=pilots.get(pid);if(!p||pid===id)continue;
   const o=RallyBoard.pick(cars,'').ms,v=cars.get(car);
   if(o<t){world++;if(p.country===country)national++;if(prev==null||o>prev)prev=o}
   if(v!=null&&v<vehicle)carRank++
  }
  return {world:{pos:world,prev,ms:t},national:{pos:national},vehicle:{pos:carRank}}
 }
 // Las bases que ya existen y las nuevas pasan por los mismos pasos. Nunca se borran datos.
 migrate(now){
  const run=(q,...args)=>this.q(q,...args);
  this.ctx.storage.transactionSync(()=>{
   const cols=run('PRAGMA table_info(pilots)').map(c=>c.name);
   for(const [c,t] of [['seen','INTEGER'],['created','INTEGER'],['hidden','INTEGER DEFAULT 0'],['banned','INTEGER DEFAULT 0']])
    if(!cols.includes(c))run(`ALTER TABLE pilots ADD COLUMN ${c} ${t}`);
   this.sql.exec(`CREATE TABLE IF NOT EXISTS reports(target TEXT,reporter TEXT,ts INTEGER,PRIMARY KEY(target,reporter));
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v);
    CREATE TABLE IF NOT EXISTS hidden_names(id TEXT,name TEXT,PRIMARY KEY(id,name))`);
   const v=run("SELECT v FROM meta WHERE k='schema'")[0]?.v||1;
   // lo que recorre tablas enteras solo corre una vez, al subir de versión
   if(v<2){
    run('UPDATE pilots SET seen=? WHERE seen IS NULL',now);
    run('UPDATE pilots SET created=? WHERE created IS NULL',now);
    for(const p of run('SELECT id,alias FROM pilots'))
     if(offensive(p.alias))run('UPDATE pilots SET hidden=1 WHERE id=?',p.id)
   }
   if(v<3){
    this.sql.exec(`DROP INDEX IF EXISTS months;
     CREATE INDEX IF NOT EXISTS month_mode ON scores(month,mode);
     CREATE INDEX IF NOT EXISTS idle ON pilots(seen)`);
    run("INSERT OR REPLACE INTO meta VALUES('schema',3)")
   }
   if(v<4){
    this.sql.exec('CREATE INDEX IF NOT EXISTS by_reporter ON reports(reporter,ts)');
    run("INSERT OR REPLACE INTO meta VALUES('schema',4)")
   }
  })
 }
 // Todas las consultas pasan por aquí para contar las filas leídas.
 q(s,...args){const c=this.sql.exec(s,...args),rows=c.toArray();this.stats.rowsRead+=c.rowsRead;this.stats.rowsWritten+=c.rowsWritten;return rows}
 alias(p){return p.hidden||p.banned?HIDDEN_ALIAS:p.alias}
 async admin(b){
  const env=this.env||{};
  if(!env.ADMIN_KEY||b.admin!==env.ADMIN_KEY)return reply({error:'No autorizado'},403);
  const dev=env.DEV_TOOLS==='1';
  if(dev&&b.action==='seed'){
   this.ctx.storage.transactionSync(()=>{
    if(b.wipe){for(const t of ['pilots','starts','scores','reports','hidden_names'])this.q('DELETE FROM '+t);this.q("DELETE FROM meta WHERE k='collapsed'")}
    for(const p of b.pilots||[])this.q(`INSERT OR REPLACE INTO pilots(id,alias,country,seen,created,hidden,banned) VALUES(?,?,?,?,?,?,?)`,
     p.id,p.alias,p.country,p.seen??Date.now(),p.created??Date.now(),p.hidden?1:0,p.banned?1:0);
    for(const r of b.scores||[])this.q('INSERT OR REPLACE INTO scores VALUES(?,?,?,?,?,?,?)',r.id,r.stage,r.car,r.mode,r.month,r.ms,JSON.stringify(r.trace||[]))
   });
   this.reset();
   return reply({ok:true})
  }
  if(b.action==='list'){
   return reply({pilots:this.q(`SELECT id,alias,country,hidden,banned,(SELECT count(*) FROM reports WHERE target=id) reports
    FROM pilots WHERE hidden=1 OR banned=1 OR id IN (SELECT target FROM reports) ORDER BY reports DESC,id`)})
  }
  if(['hide','show','ban','delete'].includes(b.action)){
   if(!code(b.id)||!this.q('SELECT 1 FROM pilots WHERE id=?',b.id).length)return bad('Ese piloto no existe.');
   this.ctx.storage.transactionSync(()=>{
    if(b.action==='hide'){this.q('UPDATE pilots SET hidden=1 WHERE id=?',b.id);this.hideName(b.id)}
    if(b.action==='ban')this.q('UPDATE pilots SET banned=1 WHERE id=?',b.id);
    if(b.action==='show'){this.q('UPDATE pilots SET hidden=0,banned=0 WHERE id=?',b.id);for(const t of ['reports WHERE target','hidden_names WHERE id'])this.q('DELETE FROM '+t+'=?',b.id)}
    if(b.action==='delete')this.erase(b.id)
   });
   this.refreshPilot(b.id);
   return reply({ok:true})
  }
  if(dev&&b.action==='stats'){const s={...this.stats,entries:this.listEntries};this.stats.rowsRead=this.stats.rowsWritten=0;return reply(s)}
  if(dev&&b.action==='memcap'&&Number.isInteger(b.entries)&&b.entries>0){this.maxEntries=b.entries;return reply({ok:true})}
  if(dev&&b.action==='migrate'){this.migrate(Date.now());return reply({ok:true})}
  if(dev&&b.action==='cleanup'&&Number.isFinite(b.now))return reply(this.cleanup(b.now));
  if(dev&&b.action==='alarm'){this.failCleanup=!!b.fail;const ok=await this.alarm();return reply({ok,next:await this.ctx.storage.getAlarm()})}
  return bad()
 }
 async fetch(req){
  let b;
  try{b=await req.json()}catch{return bad()}
  if(!b||typeof b!=='object')return bad();
  const op=new URL(req.url).pathname.split('/').pop();
  if(op==='admin')return this.admin(b);
  let id='';
  if(b.key){
   if(typeof b.key!=='string'||!/^[a-f0-9]{64}$/.test(b.key))return bad();
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.key));
   id=Array.from(new Uint8Array(hash,0,6),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
  }
  const now=new Date(),month=now.toISOString().slice(0,7),today=daily(day(now));
  if(id)this.touch(id,now.getTime());
  const {stage,car,mode}=b,st=stage===today.id?today:stages.find(s=>s.id===stage);
  const query=(s,...args)=>this.q(s,...args);
  if(op==='friends'){
   if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>30||!b.ids.every(code))return bad();
   return reply({pilots:query('SELECT id,alias,country,hidden,banned FROM pilots WHERE id IN ('+b.ids.map(()=>'?').join(',')+')',...b.ids)
    .map(p=>({id:p.id,alias:this.alias(p),country:p.country}))})
  }
  if(op==='remove'&&id){
   this.ctx.storage.transactionSync(()=>this.erase(id));
   this.notePilot(id,null);
   return reply({ok:true})
  }
  if(op==='profile'&&id){
   if(!country(b.country)||typeof b.alias!=='string'||!/^([\p{L}\p{N}_-]){3,18}$/u.test(b.alias))return bad('Usa de 3 a 18 letras, números, guiones o guiones bajos.');
   if(offensive(b.alias))return bad('Ese apodo no está permitido. Elige otro.');
   const cur=query('SELECT alias,banned FROM pilots WHERE id=?',id)[0];
   if(cur?.banned)return bad('Tu perfil online está bloqueado. Tus tiempos se guardan solo en este dispositivo.');
   if(cur&&cur.alias!==b.alias){
    if(query('SELECT 1 FROM hidden_names WHERE id=? AND name=?',id,normalize(b.alias)).length)query('UPDATE pilots SET hidden=1 WHERE id=?',id);
    else{query('DELETE FROM reports WHERE target=?',id);query('UPDATE pilots SET hidden=0 WHERE id=?',id)}
   }
   query(`INSERT INTO pilots(id,alias,country,seen,created) VALUES(?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET alias=excluded.alias,country=excluded.country,seen=excluded.seen`,id,b.alias,b.country,now.getTime(),now.getTime());
   const p=query('SELECT alias,country,hidden,banned FROM pilots WHERE id=?',id)[0];
   this.notePilot(id,p);
   return reply({id})
  }
  if(op==='tops'){
   const list=b.stages;
   if(!['Arcade','Sport','Pro'].includes(mode)||!Array.isArray(list)||!list.length||list.length>60||!list.every(s=>typeof s==='string'))return bad();
   // un reto diario de ayer (juego abierto al pasar la medianoche UTC) se omite sin tumbar el resto
   const tops={};
   for(const s of new Set(list)){
    if(s!==today.id&&!stages.some(x=>x.id===s))continue;
    const r=this.boardMem({id,stage:s,mode,car:'',country:'',month,friends:null});tops[s]={rows:r.rows.slice(0,8),mine:r.mine}
   }
   return reply({tops,month})
  }
  if(op==='report'){
   const me=id&&query('SELECT created FROM pilots WHERE id=?',id)[0];
   if(!me)return bad('Activa tu perfil online para denunciar.');
   if(!code(b.target)||b.target===id||!query('SELECT 1 FROM pilots WHERE id=?',b.target).length)return bad();
   // Solo cuentan perfiles con al menos un día y una carrera, y como mucho 5 denuncias suyas al día:
   // frena las cuentas de usar y tirar y que un veterano oculte a medio mundo. La respuesta es la misma.
   const dayAgo=now.getTime()-86400000;
   if(me.created<dayAgo&&query('SELECT 1 FROM scores WHERE id=? LIMIT 1',id).length&&
      query('SELECT count(*) n FROM reports WHERE reporter=? AND ts>?',id,dayAgo)[0].n<5){
    query('INSERT OR IGNORE INTO reports VALUES(?,?,?)',b.target,id,now.getTime());
    if(query('SELECT count(*) n FROM reports WHERE target=?',b.target)[0].n>=3){
     query('UPDATE pilots SET hidden=1 WHERE id=?',b.target);this.hideName(b.target);this.refreshPilot(b.target)
    }
   }
   return reply({ok:true})
  }
  if(!['Arcade','Sport','Pro'].includes(mode)||(!st&&!(op==='board'&&stage==='league'))||
     !(typeof car==='string'&&(Object.hasOwn(cars,car)||(!car&&op==='board'))))return bad('Tramo o modo no válido. Si ha cambiado el día, reinicia el juego.');
  if(op==='board'){
   const friends=b.friends;
   if((b.country&&!country(b.country))||(friends&&(!Array.isArray(friends)||friends.length>30||!friends.every(code))))return bad();
   const args={...b,id,month};
   return reply(b.legacy&&this.env?.DEV_TOOLS==='1'?this.boardSQL(args):this.boardMem(args))
  }
  if(op==='ghost'&&code(b.rival)){
   const row=query('SELECT trace,ms FROM scores WHERE id=? AND stage=? AND mode=? AND car=? ORDER BY ms LIMIT 1',b.rival,stage,mode,car)[0];
   return row?reply({trace:JSON.parse(row.trace),ms:row.ms}):bad()
  }
  const pilot=id&&query('SELECT * FROM pilots WHERE id=?',id)[0];
  if(!pilot)return bad('Elige tu apodo en Clasificaciones.');
  if(op==='start'){
   const ticket=crypto.randomUUID();
   query('DELETE FROM starts WHERE ts<?',now.getTime()-1800000);
   query('INSERT OR REPLACE INTO starts VALUES(?,?,?,?,?,?)',id,ticket,stage,car,mode,now.getTime());
   return reply({ticket})
  }
  if(op!=='finish'||typeof b.ticket!=='string')return bad();
  const start=query('DELETE FROM starts WHERE id=? AND ticket=? AND stage=? AND car=? AND mode=? RETURNING ts',id,b.ticket,stage,car,mode)[0];
  if(!start||!validRun(st,car,b,now-start.ts))return bad('No se pudo validar la carrera. El tiempo local se conserva.');
  query(`INSERT INTO scores VALUES(?,?,?,?,?,?,?) ON CONFLICT(id,stage,car,mode,month)
   DO UPDATE SET ms=excluded.ms,trace=excluded.trace WHERE excluded.ms<scores.ms`,id,stage,car,mode,month,b.ms,JSON.stringify(b.trace));
  this.noteRun(id,stage,car,mode,month,b.ms);
  return reply(this.placeMem(id,stage,car,mode,pilot.country))
 }
 // Consulta SQL de referencia: solo para comparar en las pruebas locales
 boardSQL({id,stage,mode,car,country,month,friends}){
  const league=stage==='league',args=[mode,league?month:stage];
  let where=league?"month=? AND length(stage)=3":"stage=?";
  if(car){where+=' AND car=?';args.push(car)}
  if(country){where+=' AND country=?';args.push(country)}
  if(friends){where+=' AND id IN ('+[id,...friends].map(()=>'?').join(',')+')';args.push(id,...friends)}
  const data=league?`SELECT id,alias,country,sum(round(1000.0*leader/ms)) points,count(*) stages FROM
   (SELECT *,min(ms) OVER(PARTITION BY stage) leader FROM best WHERE n=1) GROUP BY id`:
   'SELECT id,alias,country,car,ms FROM best WHERE n=1';
  const order=league?'points DESC':'ms';
  const rows=this.q(`WITH best AS (
   SELECT id,CASE WHEN hidden=1 OR banned=1 THEN '${HIDDEN_ALIAS}' ELSE alias END alias,country,stage,car,ms,row_number() OVER(PARTITION BY id,stage ORDER BY ms,car) n
   FROM scores JOIN pilots USING(id) WHERE mode=? AND ${where}
  ), results AS (${data}), ranked AS (
   SELECT *,rank() OVER(ORDER BY ${order}) pos,count(*) OVER() total,lag(${league?'points':'ms'}) OVER(ORDER BY ${order},id) prev FROM results)
   SELECT * FROM ranked WHERE id=? OR id IN (SELECT id FROM ranked ORDER BY pos,id LIMIT 50) ORDER BY pos,id`,...args,id);
  return {rows,mine:rows.find(r=>r.id===id)||null,month}
 }
}
