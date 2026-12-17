import {DurableObject} from 'cloudflare:workers';
import '../routes.js';
import {offensive,HIDDEN_ALIAS} from './moderation.mjs';
const {day,stages,daily,genPath}=globalThis.RallyRoutes;
const cars={chispa:45,trueno:52,clasico:47,furia:58,halcon:53,pulga:46,lince:46,bisonte:51,ciclon:52,cometa:54,relampago:55,granizo:55};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(data,status=200)=>Response.json(data,{headers:cors,status});
const bad=(msg='Datos no válidos')=>reply({error:msg},400);
const country=c=>typeof c==='string'&&/^[A-Z]{2}$/.test(c);
const code=id=>typeof id==='string'&&/^[A-F0-9]{12}$/.test(id);
export default {
 async fetch(req,env){
  if(req.method==='OPTIONS')return new Response(null,{headers:cors});
  if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return bad();
  if(Number(req.headers.get('Content-Length'))>320000)return bad();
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
  this.stats={rowsRead:0};
  this.migrate(Date.now())
 }
 // Las bases que ya existen y las nuevas pasan por los mismos pasos. Nunca se borran datos.
 migrate(now){
  this.ctx.storage.transactionSync(()=>{
   const cols=this.sql.exec('PRAGMA table_info(pilots)').toArray().map(c=>c.name);
   for(const [c,t] of [['seen','INTEGER'],['created','INTEGER'],['hidden','INTEGER DEFAULT 0'],['banned','INTEGER DEFAULT 0']])
    if(!cols.includes(c))this.sql.exec(`ALTER TABLE pilots ADD COLUMN ${c} ${t}`);
   this.sql.exec('UPDATE pilots SET seen=? WHERE seen IS NULL',now);
   this.sql.exec('UPDATE pilots SET created=? WHERE created IS NULL',now);
   this.sql.exec(`CREATE TABLE IF NOT EXISTS reports(target TEXT,reporter TEXT,ts INTEGER,PRIMARY KEY(target,reporter));
    CREATE INDEX IF NOT EXISTS months ON scores(month);
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v)`);
   const v=this.sql.exec("SELECT v FROM meta WHERE k='schema'").toArray()[0]?.v||1;
   if(v<2){
    for(const p of this.sql.exec('SELECT id,alias FROM pilots').toArray())
     if(offensive(p.alias))this.sql.exec('UPDATE pilots SET hidden=1 WHERE id=?',p.id);
    this.sql.exec("INSERT OR REPLACE INTO meta VALUES('schema',2)")
   }
  })
 }
 // Todas las consultas pasan por aquí para contar las filas leídas.
 q(s,...args){const c=this.sql.exec(s,...args),rows=c.toArray();this.stats.rowsRead+=c.rowsRead;return rows}
 alias(p){return p.hidden||p.banned?HIDDEN_ALIAS:p.alias}
 admin(b){
  const env=this.env||{};
  if(!env.ADMIN_KEY||b.admin!==env.ADMIN_KEY)return reply({error:'No autorizado'},403);
  const dev=env.DEV_TOOLS==='1';
  if(dev&&b.action==='seed'){
   this.ctx.storage.transactionSync(()=>{
    for(const p of b.pilots||[])this.q(`INSERT OR REPLACE INTO pilots(id,alias,country,seen,created,hidden,banned) VALUES(?,?,?,?,?,?,?)`,
     p.id,p.alias,p.country,p.seen??Date.now(),p.created??Date.now(),p.hidden?1:0,p.banned?1:0);
    for(const r of b.scores||[])this.q('INSERT OR REPLACE INTO scores VALUES(?,?,?,?,?,?,?)',r.id,r.stage,r.car,r.mode,r.month,r.ms,JSON.stringify(r.trace||[]))
   });
   return reply({ok:true})
  }
  if(dev&&b.action==='stats'){const s={...this.stats};this.stats.rowsRead=0;return reply(s)}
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
  const {stage,car,mode}=b,st=stage===today.id?today:stages.find(s=>s.id===stage);
  const query=(s,...args)=>this.q(s,...args);
  if(op==='friends'){
   if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>30||!b.ids.every(code))return bad();
   return reply({pilots:query('SELECT id,alias,country,hidden,banned FROM pilots WHERE id IN ('+b.ids.map(()=>'?').join(',')+')',...b.ids)
    .map(p=>({id:p.id,alias:this.alias(p),country:p.country}))})
  }
  if(op==='remove'&&id){
   this.ctx.storage.transactionSync(()=>{for(const t of ['pilots','starts','scores'])query('DELETE FROM '+t+' WHERE id=?',id)});
   return reply({ok:true})
  }
  if(op==='profile'&&id){
   if(!country(b.country)||typeof b.alias!=='string'||!/^([\p{L}\p{N}_-]){3,18}$/u.test(b.alias))return bad('Usa de 3 a 18 letras, números, guiones o guiones bajos.');
   if(offensive(b.alias))return bad('Ese apodo no está permitido. Elige otro.');
   query(`INSERT INTO pilots(id,alias,country,seen,created) VALUES(?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET alias=excluded.alias,country=excluded.country,seen=excluded.seen`,id,b.alias,b.country,now.getTime(),now.getTime());
   return reply({id})
  }
  if(!['Arcade','Sport','Pro'].includes(mode)||(!st&&!(op==='board'&&stage==='league'))||
     !(typeof car==='string'&&(Object.hasOwn(cars,car)||(!car&&op==='board'))))return bad('Tramo o modo no válido. Si ha cambiado el día, reinicia el juego.');
  if(op==='board'){
   const friends=b.friends;
   if((b.country&&!country(b.country))||(friends&&(!Array.isArray(friends)||friends.length>30||!friends.every(code))))return bad();
   return reply(this.board({...b,id,month}))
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
  // Una sola clasificación por piloto para los tres puestos, sin leer fantasmas.
  const r=query(`WITH best AS (
   SELECT id,country,min(ms) t,min(CASE WHEN car=? THEN ms END) vehicle
   FROM scores JOIN pilots USING(id) WHERE mode=? AND stage=? GROUP BY id
  ), mine AS (SELECT t,vehicle FROM best WHERE id=?)
  SELECT mine.t ms,max(best.t) FILTER(WHERE best.t<mine.t) prev,
   1+count(*) FILTER(WHERE best.t<mine.t) world,
   1+count(*) FILTER(WHERE best.t<mine.t AND country=?) national,
   1+count(*) FILTER(WHERE best.vehicle<mine.vehicle) carRank
  FROM best CROSS JOIN mine`,car,mode,stage,id,pilot.country)[0];
  return reply({world:{pos:r.world,prev:r.prev,ms:r.ms},national:{pos:r.national},vehicle:{pos:r.carRank}})
 }
 board({id,stage,mode,car,country,month,friends}){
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
