// La selección guardada (tramo y coche) pasa del formato antiguo por índice al nuevo por id
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),i=html.indexOf('function readSel(');
assert.ok(i>0,'falta function readSel en index.html');
const readSel=new Function(html.slice(i,html.indexOf('// fin readSel',i))+'return readSel')();
const ST=['fin','mon','sue','cer','ken','gal','por','cor','nor','arg','gre','aus','mex','fin2'],CA=['chispa','trueno','clasico','furia','halcon','pulga'];
test('formato antiguo: st=12 era el reto diario',()=>assert.deepEqual(readSel({st:12,car:1},12,ST,CA),{stage:'daily',car:'trueno'}));
test('formato antiguo: índice de tramo y de coche',()=>assert.deepEqual(readSel({st:3,car:0},12,ST,CA),{stage:'cer',car:'chispa'}));
test('formato nuevo por id se respeta',()=>assert.deepEqual(readSel({stage:'fin2',car:'pulga'},12,ST,CA),{stage:'fin2',car:'pulga'}));
test('basura: valores por defecto',()=>{assert.deepEqual(readSel(null,12,ST,CA),{stage:'fin',car:'trueno'});assert.deepEqual(readSel({stage:'xxx',car:'zz'},12,ST,CA),{stage:'fin',car:'trueno'})});
