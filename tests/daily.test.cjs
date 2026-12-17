// El reto diario debe ser el mismo para todos los días, antes y después de añadir tramos
const test=require('node:test'),assert=require('node:assert/strict');
require('../routes.js');
const {daily}=globalThis.RallyRoutes,fixture=require('./fixtures/daily-before.json');
test('el reto diario no cambia al ampliar los tramos',()=>{
 for(const f of fixture){const d=daily(f.dkey);assert.deepEqual({dkey:f.dkey,id:d.id,baseId:d.base.id,seed:d.seed,len:d.len},f)}
});
