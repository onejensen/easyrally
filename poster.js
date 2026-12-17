// Póster de los 70 detrás del menú: sol con rayas de atardecer, colinas por capas, carretera,
// pinos y las tres franjas. El dibujo es siempre el mismo; los colores salen de variables CSS
// (--ps-*) que cambian según el firme del rally elegido, así el cambio se funde con transiciones.
globalThis.RallyPoster=(()=>{
const SURFS=['grava','barro','nieve','arena','asfalto','roja'];
const KEYS=['sky1','sky2','sun1','sun2','h1','h2','h3','road','tree','cloud'];
// por firme, en el orden de KEYS
const PAL={
 grava:  ['#f7e7c9','#f2c693','#eaa93c','#e0782f','#b8c49a','#7fae8c','#3f8a78','#ead2a2','#2e5e52','#fbf3e4'], // colinas verdes, camino de arena, pinos
 barro:  ['#e6e0d2','#cfc3ad','#d9b878','#c98f52','#8fa585','#5e8a6a','#3a6650','#8a6a48','#24473a','#f1ede4'], // verdes profundos, camino marrón, cielo gris
 nieve:  ['#f3f1ec','#dfe6ea','#f2d29a','#eab07a','#dde6ec','#c4d4df','#f4f6f7','#b9c6cf','#3e6a64','#ffffff'], // colinas blancas y azuladas, cielo pálido
 arena:  ['#f8e9c8','#f3cf92','#f6dfa0','#f0c36c','#e8c384','#d9a45f','#c4853f','#f0dcae','#8a7a3c','#fbf2df'], // dunas ocre, sol alto y claro, matorral
 asfalto:['#f4e8d0','#eac9a0','#eaa93c','#d8703a','#c2c48e','#93a86e','#5f8a5a','#8b8780','#3c5e44','#fbf4e6'], // verde y olivo, carretera gris
 roja:   ['#f7e4c6','#efbd8c','#eda24a','#d7663a','#d9a079','#c07650','#a5532f','#e6c19a','#5a5a32','#fbefdf']  // tierra roja y teja
};
const norm=s=>SURFS.includes(s)?s:'grava';
function vars(surf){const p=PAL[norm(surf)],o={};KEYS.forEach((k,i)=>o['--ps-'+k]=p[i]);return o}
function apply(el,surf){const s=norm(surf);for(const [k,v] of Object.entries(vars(s)))el.style.setProperty(k,v);el.dataset.surf=s}
const tree=(x,y,h)=>`<path class="ps-tree" d="M${x} ${y} l${h*.32} ${-h} l${h*.32} ${h}z"/>`;
function svg(){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">`
 +`<defs><linearGradient id="psSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ps-sky1)"/><stop offset="1" style="stop-color:var(--ps-sky2)"/></linearGradient></defs>`
 +`<rect class="ps-sky" width="1600" height="900" fill="url(#psSky)"/>`
 +`<g class="ps-clouds"><rect class="ps-cloud" x="150" y="140" width="230" height="38" rx="19"/><rect class="ps-cloud" x="250" y="196" width="150" height="30" rx="15"/><rect class="ps-cloud" x="760" y="110" width="200" height="34" rx="17"/><rect class="ps-cloud" x="1340" y="210" width="170" height="30" rx="15"/></g>`
 +`<g class="ps-sunG"><circle class="ps-sun" cx="1180" cy="560" r="250"/><circle class="ps-sun2" cx="1180" cy="560" r="190"/>`
 +`<rect class="ps-band" x="900" y="470" width="600" height="10"/><rect class="ps-band" x="900" y="505" width="600" height="15"/><rect class="ps-band" x="900" y="545" width="600" height="21"/><rect class="ps-band" x="900" y="592" width="600" height="28"/></g>`
 +`<path class="ps-h1" d="M0 610 C200 540 380 560 560 600 C760 640 900 560 1100 590 C1300 620 1450 560 1600 580 L1600 900 L0 900Z"/>`
 +`<path class="ps-h2" d="M0 680 C180 640 360 650 520 690 C700 730 860 650 1060 670 C1260 690 1420 650 1600 670 L1600 900 L0 900Z"/>`
 +`<path class="ps-h3" d="M0 760 C220 720 420 740 620 770 C820 800 1000 740 1220 750 C1400 760 1500 740 1600 750 L1600 900 L0 900Z"/>`
 +`<path class="ps-road" d="M1130 900 C1120 840 1060 800 980 770 C930 750 930 720 990 700 C1040 683 1080 668 1060 650 L1075 650 C1110 672 1080 700 1020 716 C960 732 975 760 1030 782 C1120 815 1190 850 1210 900Z"/>`
 +tree(1380,700,70)+tree(1420,710,84)+tree(1470,705,64)+tree(840,690,58)+tree(875,698,70)+tree(250,742,52)+tree(285,748,62)
 +`<rect class="ps-stripe s1" y="858" width="1600" height="12"/><rect class="ps-stripe s2" y="872" width="1600" height="12"/><rect class="ps-stripe s3" y="886" width="1600" height="14"/>`
 +`</svg>`}
return {SURFS,KEYS,vars,svg,apply}
})();
