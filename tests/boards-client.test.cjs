// Cliente de clasificaciones: bloqueo local, panel del inicio con una petición y refresco cada minuto
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../boards.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8');
const ctx={};vm.createContext(ctx);vm.runInContext(src,ctx);
test('hide quita los bloqueados sin tocar las posiciones',()=>{
 const out=ctx.createBoards.hide([{id:'A',pos:1},{id:'B',pos:2},{id:'C',pos:3}],['B']);
 assert.deepEqual(out.map(r=>[r.id,r.pos]),[['A',1],['C',3]]);
 assert.deepEqual(ctx.createBoards.hide([{id:'A',pos:1}],[]).map(r=>r.id),['A']);
});
test('la tabla abierta se refresca cada minuto, no cada 30 s',()=>{
 assert.ok(!/setInterval\([^;]*30000\)/.test(src),'30000');
 assert.ok(/setInterval\([^;]*60000\)/.test(src),'60000');
});
test('el panel del inicio pide todos los tramos en una sola petición',()=>{
 assert.ok(src.includes("api('tops'"));
 assert.ok(!src.includes('async function top('));
 assert.ok(html.includes('boards.tops('));
 assert.ok(html.includes('boards.visible('));
});
test('cada fila de otro piloto ofrece denunciar y bloquear',()=>{
 for(const t of ['pilotMore','Denunciar apodo','Bloquear','Gracias. Lo revisaremos.','Activa tu perfil online para denunciar.',"api('report'",'Desbloquear'])assert.ok(src.includes(t),t);
 assert.ok(html.includes('id="blockedList"'));
});
test('una petición fallida se guarda un minuto: el panel no reintenta cada 7 s',async()=>{
 let t=0,calls=0;const get=ctx.createBoards.memo(()=>{calls++;return Promise.reject(Error('x'))},300000,60000,()=>t);
 await get('k').catch(()=>{});t=7000;await get('k').catch(()=>{});t=59000;await get('k').catch(()=>{});
 assert.equal(calls,1);
 t=61000;await get('k').catch(()=>{});assert.equal(calls,2);
});
test('una petición correcta se guarda 5 minutos y se puede vaciar',async()=>{
 let t=0,calls=0;const get=ctx.createBoards.memo(()=>{calls++;return Promise.resolve(calls)},300000,60000,()=>t);
 assert.equal(await get('k'),1);t=299000;assert.equal(await get('k'),1);
 t=301000;assert.equal(await get('k'),2);
 get.clear();assert.equal(await get('k'),3);
});
test('la clave de tops no depende del orden de los tramos',()=>{
 assert.equal(ctx.createBoards.topsKey(['fin','ken','d20261217'],'Sport'),ctx.createBoards.topsKey(['ken','d20261217','fin'],'Sport'));
 assert.notEqual(ctx.createBoards.topsKey(['fin'],'Sport'),ctx.createBoards.topsKey(['fin'],'Pro'));
});
test('al vetado no se le pide cambiar el apodo, a quien tiene un apodo rechazado sí',()=>{
 const note=ctx.createBoards.raceNote;
 const banned=note('Tu perfil online está bloqueado. Tus tiempos se guardan solo en este dispositivo.');
 assert.ok(!banned.includes('Cámbialo'),banned);
 assert.equal(note('Ese apodo no está permitido. Elige otro.'),'Ese apodo no está permitido. Elige otro. Cámbialo en Ajustes › Piloto.');
 assert.equal(note(''),'Sin conexión en la salida. Tiempo solo local.');
});
