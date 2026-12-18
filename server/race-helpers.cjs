// Carreras de prueba válidas para el servidor: las usan test-public.cjs y test-migrate.cjs
require('../routes.js');
const {stages,genPath}=globalThis.RallyRoutes;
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
module.exports={trace,quickRun};
