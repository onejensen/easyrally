// Póster de los 70 detrás del menú: un paisaje por firme, colores por variables CSS
const test=require('node:test'),assert=require('node:assert/strict');
require('../routes.js');require('../poster.js');
const P=globalThis.RallyPoster,{stages}=globalThis.RallyRoutes;
const HEX=/^#[0-9a-f]{6}$/;
test('un póster por firme y todos los firmes del juego cubiertos',()=>{
 assert.deepEqual(P.SURFS,['grava','barro','nieve','arena','asfalto','roja']);
 for(const s of stages)assert.ok(P.SURFS.includes(s.surf),s.id+' usa '+s.surf)});
test('cada firme da todas las variables en hex',()=>{for(const s of P.SURFS){const v=P.vars(s);
 assert.deepEqual(Object.keys(v).sort(),P.KEYS.map(k=>'--ps-'+k).sort());for(const c of Object.values(v))assert.match(c,HEX)}});
test('firme desconocido usa la grava',()=>assert.deepEqual(P.vars('marte'),P.vars('grava')));
test('los seis paisajes son distintos',()=>assert.equal(new Set(P.SURFS.map(s=>P.vars(s)['--ps-h3']+P.vars(s)['--ps-road'])).size,6));
test('el SVG tiene sus capas y no lleva colores fijos',()=>{const s=P.svg(),n=c=>(s.match(new RegExp('class="[^"]*\\b'+c+'\\b','g'))||[]).length;
 assert.match(s,/viewBox="0 0 1600 900"/);assert.match(s,/preserveAspectRatio="xMidYMid slice"/);
 for(const c of ['ps-sky','ps-sun','ps-sun2','ps-h1','ps-h2','ps-h3','ps-road'])assert.equal(n(c),1,c);
 assert.equal(n('ps-band'),4);assert.ok(n('ps-tree')>=3);assert.ok(n('ps-cloud')>=2);assert.equal(n('ps-stripe'),3);
 assert.doesNotMatch(s,/fill="#/)});
test('apply pone las variables y el firme',()=>{const set={},el={style:{setProperty:(k,v)=>set[k]=v},dataset:{}};
 P.apply(el,'nieve');assert.deepEqual(set,P.vars('nieve'));assert.equal(el.dataset.surf,'nieve');
 P.apply(el,'xx');assert.equal(el.dataset.surf,'grava')});
