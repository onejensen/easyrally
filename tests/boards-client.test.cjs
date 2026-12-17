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
