// Revisión de apodos denunciados.
// Uso: node server/admin.cjs <list|hide|show|ban|delete> [ID] [--url URL]
// La clave sale de ADMIN_KEY o de server/.admin-key. La URL por defecto es la del juego (SITE en index.html).
const fs=require('node:fs'),path=require('node:path');
const args=process.argv.slice(2),flag=args.indexOf('--url');
const url=flag>=0?args.splice(flag,2)[1]:fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/const SITE='([^']+)'/)[1];
const [action,id]=args;
const help='Uso: node server/admin.cjs <list|hide|show|ban|delete> [ID] [--url URL]';
if(!['list','hide','show','ban','delete'].includes(action)||(action!=='list'&&!/^[A-F0-9]{12}$/.test(id||''))){console.error(help);process.exit(2)}
let key=process.env.ADMIN_KEY;
if(!key){try{key=fs.readFileSync(path.join(__dirname,'.admin-key'),'utf8').trim()}catch{}}
if(!key){console.error('Falta la clave: define ADMIN_KEY o crea server/.admin-key');process.exit(2)}
(async()=>{
 const res=await fetch(new URL('api/v1/admin',url.endsWith('/')?url:url+'/'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({admin:key,action,id})});
 const data=await res.json().catch(()=>({error:'Respuesta no válida ('+res.status+')'}));
 if(!res.ok){console.error('Error: '+(data.error||res.status));process.exit(1)}
 if(action!=='list'){console.log('Hecho: '+action+' '+id);return}
 if(!data.pilots.length){console.log('No hay apodos denunciados, ocultos ni vetados.');return}
 const rows=[['ID','Apodo','País','Denuncias','Estado'],...data.pilots.map(p=>[p.id,p.alias,p.country,String(p.reports),p.banned?'vetado':p.hidden?'oculto':'visible'])];
 const w=rows[0].map((_,i)=>Math.max(...rows.map(r=>r[i].length)));
 for(const [n,r] of rows.entries()){console.log(r.map((c,i)=>c.padEnd(w[i])).join('  '));if(!n)console.log(w.map(x=>'-'.repeat(x)).join('  '))}
})().catch(e=>{console.error('Error: '+e.message);process.exit(1)})
