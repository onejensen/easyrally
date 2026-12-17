// Los 12 coches: mismos id y velocidad punta en el juego y en el validador del servidor
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
require('../routes.js');require('../progress.js');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),worker=fs.readFileSync(__dirname+'/../server/worker.js','utf8');
const grab=(start,end)=>{const i=html.indexOf(start);assert.ok(i>=0,start);return html.slice(i,html.indexOf(end,i)+end.length)};
const CARS=new Function(grab('const CARS=[','\n];')+'return CARS')();
const difficulty=new Function(grab('const difficulty={','};')+'return difficulty')();
const teamColors=new Function(grab('const teamColors={','};')+'return teamColors')();
const server=new Function('return '+worker.match(/const cars=(\{[^}]*\})/)[1])();
const P=globalThis.RallyProgress;
test('12 coches con id únicos',()=>{assert.equal(CARS.length,12);assert.equal(new Set(CARS.map(c=>c.id)).size,12)});
test('el servidor conoce los mismos coches con la misma punta',()=>assert.deepEqual(server,Object.fromEntries(CARS.map(c=>[c.id,c.v]))));
test('cada coche tiene dificultad y pintura',()=>{for(const c of CARS){assert.ok(c.id in difficulty,c.id);assert.ok(Number.isInteger(teamColors[c.id]),c.id)}});
test('coches iniciales y orden de desbloqueo cubren todos',()=>assert.deepEqual([...P.START_CARS,...P.CAR_ORDER].sort(),CARS.map(c=>c.id).sort()));
test('nuevos coches con los valores fijados',()=>{
 const want={lince:['Lince','rwd',46,2],bisonte:['Bisonte','awd',51,2],ciclon:['Ciclón','awd',52,2],cometa:['Cometa','awd',54,1],relampago:['Relámpago','awd',55,2],granizo:['Granizo','awd',55,1]};
 for(const [id,[name,drive,v,d]] of Object.entries(want)){const c=CARS.find(x=>x.id===id);assert.ok(c,id);assert.deepEqual([c.name,c.drive,c.v,difficulty[id]],[name,drive,v,d])}
});
test('Trueno se muestra como Tormenta y conserva su id',()=>{const c=CARS.find(x=>x.id==='trueno');assert.equal(c.name,'Tormenta');assert.equal(c.legacy,'Trueno')});
