// Estilo del menú «folleto de los 70»: paleta, contraste y nada del estilo afilado
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),css=html.slice(html.indexOf('<style>')+7,html.indexOf('</style>'));
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>({sel:m[1].trim(),body:m[2]}));
const BAD=[[/clip-path\s*:\s*polygon/,'esquina cortada'],[/skewX/,'inclinado'],[/\b(Racing|Chakra)\b/,'letra vieja'],[/repeating-linear-gradient/,'rayas'],[/linear-gradient\(\s*(?!0deg|90deg|180deg)\d+deg/,'franja diagonal']];
// keys: 'x' = el selector contiene x; 'x$' = algún selector de la lista es exactamente x
const hits=(sel,keys)=>sel.split(',').map(s=>s.trim()).some(s=>keys.some(k=>k.endsWith('$')?s===k.slice(0,-1):s.includes(k)));
const dirty=keys=>rules.filter(r=>hits(r.sel,keys)).flatMap(r=>BAD.filter(([re])=>re.test(r.body)).map(([,w])=>r.sel+' → '+w));
const root=Object.fromEntries([...(css.match(/:root\{([^}]*)\}/)||['',''])[1].matchAll(/--([\w]+)\s*:\s*(#[0-9a-fA-F]{6})/g)].map(m=>[m[1],m[2].toLowerCase()]));
const L=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const ratio=(a,b)=>{const x=L(root[a]),y=L(root[b]);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
test('paleta en :root',()=>{for(const k of ['paper','tile','edge','pill','ink','ink2','mute','acc','accD','onAcc','mus','teal','tealD','gold','silver','bronze','novBg','nov','medBg','med','expBg','exp','lockBg','lockInk'])assert.match(root[k]||'',/^#[0-9a-f]{6}$/,k)});
test('contraste de los textos',()=>{for(const [a,b] of [['ink','paper'],['ink2','paper'],['mute','paper'],['mute','tile'],['mute','pill'],['ink','tile'],['ink2','pill'],['nov','novBg'],['med','medBg'],['exp','expBg'],['lockInk','lockBg'],['onAcc','teal']])assert.ok(ratio(a,b)>=4.5,a+' sobre '+b+': '+ratio(a,b).toFixed(2));
 assert.ok(ratio('onAcc','acc')>=3,'botón de acento')});
test('inicio y mejores tiempos sin estilo afilado',()=>assert.deepEqual(dirty(['#menu$','#menu .card','#home','.hero','.hub','.bar','.launch','#menu .go','#today','#hiscore','#hs','.hsStage','.hsTimer']),[]));
test('foco naranja',()=>{const r=rules.find(r=>/(^|,)\s*\.gpf\b/.test(r.sel));assert.ok(r,'falta regla .gpf');assert.match(r.body,/var\(--acc\)/)});
test('inicio sin foto y con franjas',()=>{assert.doesNotMatch(css,/url\(og\.jpg\)/);const h=html.slice(html.indexOf('id="home"'),html.indexOf('class="hubBody"'));assert.match(h,/class="stripes"/)});
// póster y fondo según de dónde vienes
const fb=html.indexOf('function backdropFor(');
const backdropFor=fb>0?new Function(html.slice(fb,html.indexOf('// fin backdropFor',fb))+'return backdropFor')():null;
test('fondo según de dónde vienes',()=>{assert.ok(backdropFor,'falta backdropFor');
 assert.equal(backdropFor('menu',false),'poster');assert.equal(backdropFor('race',true),'race');assert.equal(backdropFor('count',true),'race');assert.equal(backdropFor('done',false),'race')});
test('póster montado y enganchado',()=>{assert.match(html,/<script src="poster\.js"><\/script>/);assert.match(html,/id="poster"/);
 const i=html.indexOf('function refreshMenu('),rm=html.slice(i,html.indexOf('\nfunction ',i+1));assert.match(rm,/RallyPoster\.apply\(\$\('poster'\),STAGES\[stI\]\.surf\)/);
 assert.match(html,/dataset\.back=backdropFor\(state,paused\)/);
 for(const f of ['packaging/web.cjs','packaging/verify.cjs'])assert.match(fs.readFileSync(__dirname+'/../'+f,'utf8'),/'poster\.js'/,f)});
test('póster quieto con movimiento reducido',()=>assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*#poster/));
// tramos y garaje
test('tramos y garaje sin estilo afilado',()=>assert.deepEqual(dirty(['#pick','#stList','#carList','.showroom','.tile','.pips','.medal','#garage']),[]));
test('estudio del garaje en crema y arena',()=>{assert.match(html,/studio\.background=new THREE\.Color\(0xf7eedc\)/);assert.doesNotMatch(html,/0x15283d/);
 const k=html.indexOf('const edge=new THREE.Mesh'),e=html.slice(k,html.indexOf('\n',k));assert.ok(k>0,'falta el aro del estudio');assert.match(e,/0xeaa93c/)});
// resto de menús y diálogos
test('resto de menús y diálogos sin estilo afilado',()=>assert.deepEqual(dirty(['#boards','#friendsPanel','#boardRows','.filters','.pilotRow','#pilotSummary','.liveTag','#series','#events','#cfg','#general','#controls','#guide','#keyList','#keyDef','.pilotGrid','#ach','.achs','#firstPilot','#rotate','#menu input','#menu select']),[]));
test('boards.js sin colores del estilo viejo',()=>assert.doesNotMatch(fs.readFileSync(__dirname+'/../boards.js','utf8'),/#0c1d39|#14305a|#2a5290|#ffd21a|Racing|Chakra|skewX/));
// pausa, resultado, velo y avisos
test('pausa, resultado y avisos sin estilo afilado',()=>assert.deepEqual(dirty(['#pause','#res','table.res','.sectorGoal','.sectorBest','.win','.demoRes','#achT']),[]));
test('velo cálido en lugar del gris',()=>{const f=rules.find(r=>r.sel.includes('#c.frozen'));assert.ok(f);assert.doesNotMatch(f.body,/grayscale/);
 assert.ok(rules.some(r=>r.sel.includes('#menu[data-back=race]')&&/background/.test(r.body)),'falta el velo')});
test('pausa con franjas y redibujado al cambiar tamaño',()=>{const p=html.slice(html.indexOf('id="pause"'),html.indexOf('</div>',html.indexOf('id="pause"')));assert.match(p,/class="stripes"/);
 const r=html.slice(html.indexOf('function resize('),html.indexOf('\n',html.indexOf('function resize(')));assert.match(r,/if\((frozen\|\|paused|paused\|\|frozen)\)renderer\.render\(scene,camera\)/)});
// limpieza final
test('ningún resto del estilo afilado en todo el CSS',()=>{const bad=rules.flatMap(r=>BAD.filter(([re])=>re.test(r.body)).map(([,w])=>r.sel+' → '+w));assert.deepEqual(bad,[])});
test('sin letras viejas en el juego ni en vendor',()=>{assert.doesNotMatch(html,/Racing|Chakra/);
 for(const f of ['racing-sans-one-latin.woff2','chakra-petch-500-latin.woff2','chakra-petch-700-latin.woff2','RACING-CHAKRA-OFL.txt'])assert.ok(!fs.existsSync(__dirname+'/../vendor/'+f),f)});
// revisión final
test('bloqueados legibles: sin opacidad encima del color de bloqueo',()=>{
 const bad=rules.filter(r=>r.sel.split(',').map(s=>s.trim()).some(s=>s==='#events button:disabled'||/\.tile\.lock$/.test(s))&&/(^|;)\s*opacity\s*:/.test(r.body)).map(r=>r.sel);
 assert.deepEqual(bad,[])});
test('móvil apaisado: los botones del inicio no bajan de su tamaño anterior',()=>{
 const i=css.indexOf('@media(max-height:520px) and (orientation:landscape){'),blk=css.slice(i,css.indexOf('\n}',i));assert.ok(i>0);
 const minH=sel=>{const m=[...blk.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(m=>m[1].split(',').map(s=>s.trim()).includes(sel)&&/min-height/.test(m[2]));return m?parseFloat(m[2].match(/min-height:(\d+)/)[1]):0};
 for(const [s,v] of [['.hub .launch',59],['#today',50],['.hub .bar button',42],['.routes button',62]])assert.ok(minH(s)>=v,s+' ≥ '+v+'px (hay '+minH(s)+')');
 // y en pantalla grande tampoco (antes: Jugar 59 px, Reto diario 50 px)
 const base=sel=>{const r=rules.find(r=>r.sel.split(',').map(x=>x.trim()).includes(sel)&&/min-height/.test(r.body));return r?parseFloat(r.body.match(/min-height:(\d+)/)[1]):0};
 assert.ok(base('.hub .launch')>=59,'Jugar ≥ 59');assert.ok(base('#today')>=50,'Reto ≥ 50')});
test('si falta poster.js el juego sigue: cada uso de RallyPoster va con guarda',()=>{
 const uses=[...html.matchAll(/RallyPoster\.(svg|apply)\(/g)];assert.ok(uses.length>=2);
 for(const u of uses)assert.match(html.slice(u.index-60,u.index),/if\(window\.RallyPoster\)[^;]*$/,'sin guarda en '+html.slice(u.index-30,u.index+30))});
