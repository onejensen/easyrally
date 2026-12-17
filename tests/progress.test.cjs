// Progresión: calendario de rallies, coches que se abren, compras, temporadas, licencia y migración
const test=require('node:test'),assert=require('node:assert/strict');
require('../routes.js');require('../progress.js');
const P=globalThis.RallyProgress,{rallies}=globalThis.RallyRoutes;
const done=(s,...ids)=>{for(const r of ids)for(const id of rallies.find(x=>x.id===r).stages)s.scores[id]=2;return s};
const names=Object.fromEntries(rallies.map(r=>[r.id,r.name]));
test('estado vacío: solo el primer rally y los coches iniciales',()=>{
 const s=P.empty();
 assert.equal(P.rallyOpen(s,'fin'),true);assert.equal(P.rallyOpen(s,'mon'),false);
 assert.equal(P.carOpen(s,'trueno'),true);assert.equal(P.carOpen(s,'pulga'),false);
});
test('completar un rally abre el siguiente y un coche',()=>{
 const s=done(P.empty(),'fin');
 assert.equal(P.rallyOpen(s,'mon'),true);assert.equal(P.doneCount(s),1);
 assert.equal(P.carOpen(s,'pulga'),true);assert.equal(P.carOpen(s,'lince'),false);
});
test('demo: solo fin, mon y sue y los coches iniciales',()=>{
 const s=done(P.empty(),'fin','mon','sue');
 assert.equal(P.rallyOpen(s,'mex',{demo:true}),false);assert.equal(P.rallyOpen(s,'sue',{demo:true}),true);
 assert.equal(P.carOpen(s,'pulga',{demo:true}),false);
 assert.equal(P.stageOpen(s,'sue3',{demo:true}),true);assert.equal(P.stageOpen(s,'mex',{demo:true}),false);
});
test('compras abren sin contar como completados',()=>{
 const s=P.empty();s.bought.rallies=['aus'];s.bought.cars=['furia'];
 assert.equal(P.rallyOpen(s,'aus'),true);assert.equal(P.doneCount(s),0);assert.equal(P.carOpen(s,'furia'),true);
 assert.equal(P.stageOpen(s,'aus2'),true);
});
test('careerNext sigue el calendario y los tramos en orden',()=>{
 const s=P.empty();assert.equal(P.careerNext(s),'fin');
 s.scores.fin=1;assert.equal(P.careerNext(s),'fin2');
 assert.equal(P.careerNext(done(P.empty(),...P.CALENDAR)),null);
});
test('licencia según rallies completados',()=>{
 const cal=P.CALENDAR,at=n=>P.licence(done(P.empty(),...cal.slice(0,n)));
 assert.deepEqual([0,3,6,9,13].map(at),['Local','Regional','Nacional','Internacional','Élite']);
 assert.equal(P.stars(done(P.empty(),'fin')),3);
});
test('temporadas: abiertas cuando sus 4 rallies lo están',()=>{
 assert.equal(P.seasonOpen(P.empty(),0),false);
 const s=P.empty();s.grand.rallies=['fin','mon','sue','mex'];assert.equal(P.seasonOpen(s,0),true);
 assert.deepEqual(P.SEASONS[0],['fin','mon','sue','mex']);
});
test('migración desde la carrera antigua de 12 tramos',()=>{
 const s=P.migrate([4,3,2,2,2,2,2,2,2,2,2,2],['clasico']);
 assert.equal(s.scores.fin,4);
 for(const r of ['fin','mon','sue','cer','ken','gal','por','cor','nor','arg','gre','aus'])assert.equal(P.rallyOpen(s,r),true,r);
 assert.equal(P.rallyOpen(s,'mex'),false);assert.equal(P.carOpen(s,'clasico'),true);assert.equal(P.doneCount(s),0);
 const p=P.migrate([3,2],[]);assert.equal(P.rallyOpen(p,'mon'),true);assert.equal(P.rallyOpen(p,'sue'),false);
});
test('textos de los candados',()=>{
 assert.equal(P.hint('rally','ken',names),'Termina el rally de Cerdeña');
 assert.equal(P.hint('car','bisonte',names),'Termina 4 rallies');
 assert.equal(P.hint('car','pulga',names),'Termina 1 rally');
});
test('coches: iniciales más orden de desbloqueo',()=>{
 assert.deepEqual(P.START_CARS,['chispa','trueno','clasico']);
 assert.deepEqual(P.CAR_ORDER,['pulga','lince','halcon','bisonte','cometa','ciclon','granizo','relampago','furia']);
});
