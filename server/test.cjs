// Solo contra wrangler dev local, con una base de pruebas aislada.
const assert=require('node:assert/strict');
require('../routes.js');
const {stages,genPath,day,daily}=RallyRoutes;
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
async function call(op,body,ok=true){
 const res=await fetch('http://127.0.0.1:8794/api/v1/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const value=await res.json();assert.equal(res.ok,ok,op+' '+value.error);return value
}
(async()=>{
 const today=daily(day(new Date()));
 const drivers=[];
 for(let i=0;i<6;i++){
  const key=crypto.randomUUID().replaceAll('-','').repeat(2);
  const {id}=await call('profile',{key,alias:'Prueba'+i,country:i===1?'IT':'ES'});
  // el piloto 2 corre un tramo 2 de rally con un coche nuevo
  const st=i===4?today:i===2?stages.find(s=>s.id==='fin2'):stages[0],ms=76000+i*2000;
  const opts={key,stage:st.id,mode:i===5?'Arcade':i===3?'Pro':'Sport',car:i===1?'furia':i===2?'granizo':'trueno'};
  const {ticket}=await call('start',opts);
  drivers.push({id,opts,run:{...opts,ticket,ms,sp:[Math.round(ms/3),Math.round(2*ms/3)],trace:trace(st,ms)}})
 }
 const friend=await call('friends',{ids:[drivers[1].id]});
 assert.deepEqual(friend.pilots,[{id:drivers[1].id,alias:'Prueba1',country:'IT'}]);
 await call('friends',{ids:['invalid']},false);
 await call('friends',{ids:Array(31).fill(drivers[1].id)},false);
 console.log('starts OK');
 await new Promise(r=>setTimeout(r,87000));
 await call('finish',{...drivers[5].run,mode:'Pro'},false);
 console.log('PASS Arcade to Pro rejected');
 for(const d of drivers)console.log(d.opts.stage,(await call('finish',d.run)).world.pos);
 const {run,opts,id}=drivers[0];

 await call('finish',run,false);
 const board=async args=>(await call('board',{...opts,car:'',...args})).rows;
 assert.equal((await board({})).length,2);assert.equal((await board({mode:'Pro'})).length,1);assert.equal((await board({mode:'Arcade'})).length,1);
 assert.equal((await board({country:'ES'})).length,1);assert.equal((await board({car:'trueno'})).length,1);
 assert.equal((await board({stage:'fin2',mode:'Sport'})).length,1);
 assert.equal((await board({stage:'league'}))[0].points,1000);
 assert.equal((await board({friends:[drivers[1].id]})).length,2);
 assert.equal((await board({stage:today.id})).length,1);
 assert.deepEqual((await call('ghost',{...opts,rival:id})).trace,run.trace);
 const {ticket}=await call('start',opts);await call('finish',{...run,ticket,ms:1000},false);
 console.log('PASS filters, ghost, replay, time, daily, monthly');
})()
