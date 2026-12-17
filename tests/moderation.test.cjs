// Filtro de apodos del servidor (server/moderation.mjs)
const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../server/moderation.mjs');

test('normaliza acentos, números típicos y separadores',async()=>{
 const {normalize}=await load();
 assert.equal(normalize('Ñándú_-07'),'nanduot');
});

test('detecta apodos ofensivos aunque se disfracen',async()=>{
 const {offensive}=await load();
 for(const a of ['Cabron_9','C4BR0N','puta-ma','fuck1','Culo'])assert.equal(offensive(a),true,a);
});

test('no confunde nombres normales con palabras ofensivas',async()=>{
 const {offensive}=await load();
 for(const a of ['Prueba0','Onejensen','Sebastian','Scunthorpe','Cassandra','Vehiculo','Calculo'])assert.equal(offensive(a),false,a);
});

test('el apodo oculto es «Piloto»',async()=>{
 const {HIDDEN_ALIAS}=await load();
 assert.equal(HIDDEN_ALIAS,'Piloto');
});
