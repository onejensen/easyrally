// Rallies por país: 16 rallies de 3 tramos; los 12 tramos originales no se mueven
const test=require('node:test'),assert=require('node:assert/strict');
require('../routes.js');
const {stages,rallies,genPath}=globalThis.RallyRoutes;
const OLD=['fin','mon','sue','cer','ken','gal','por','cor','nor','arg','gre','aus'];
test('48 tramos con id únicos y los 12 originales primero',()=>{
 assert.equal(stages.length,48);
 assert.equal(new Set(stages.map(s=>s.id)).size,48);
 assert.deepEqual(stages.slice(0,12).map(s=>s.id),OLD);
});
test('16 rallies de 3 tramos con leg 1, 2 y 3',()=>{
 assert.equal(rallies.length,16);
 for(const r of rallies){
  assert.equal(r.stages.length,3,r.id);
  const legs=r.stages.map(id=>stages.find(s=>s.id===id));
  assert.deepEqual(legs.map(s=>s.leg),[1,2,3],r.id);
  for(const s of legs)assert.equal(s.rally,r.id);
  assert.match(legs[0].id,/^[a-z]{3}$/);assert.equal(legs[0].id,r.id);
  for(const s of legs.slice(1))assert.match(s.id,/^[a-z]{3}[23]$/);
  assert.ok(r.name);
 }
});
test('todos los tramos generan trazado y los nuevos miden entre 3 y 6 km',()=>{
 for(const s of stages){assert.ok(genPath(s),s.id);if(!OLD.includes(s.id))assert.ok(s.len>=3000&&s.len<=6000,s.id+' '+s.len)}
});
