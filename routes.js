// Mismo trazado determinista en el juego y en el validador de tiempos.
globalThis.RallyRoutes=(()=>{
const D2R=Math.PI/180,NBD=6;
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const day=d=>d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate();
const STAGES=[
 {id:'fin',name:'Finlandia',sub:'Lagos y saltos',surf:'grava',len:4300,W:9,seed:7,rad:650,
  gen:{str:[50,200],ang:[18,70],r:[60,170],hp:.03,hr:21,sh:.12,lad:0,min:40},hill:[6,.011,2.5,.028,0],sm:24,water:-4.5,crest:{d:7,h:[1.5,2.9]},
  sky:[0x4f9fe0,0xd3ecf7],fog:[90,620],sun:[0xfff0d0,.85],hemi:[0xe6f6ff,0x5f8f4e],ground:[0x8cc06a,0x5c9e58],
  trees:{pine:.55,birch:.45},td:1.4,tuft:[0x6fae4a,0x88c25a,0x9fbf5e],tuftH:1,flowers:.8,rock:0x9e9a92,rockK:1,mtn:[0x7f98a8,0x8aa4b2],mtnH:1,snow:0,deco:'bales',offGrip:16,offV:26,offDrag:.38,
  desc:'Grava rápida entre pinos, abedules y lagos. Las crestas te hacen volar: llega recto.'},
 {id:'mon',name:'Montecarlo',sub:'Puerto de montaña',surf:'asfalto',len:3700,W:8,seed:3,rad:520,
  gen:{str:[40,140],ang:[25,95],r:[35,110],hp:.3,hr:17,sh:.1,lad:.6,min:30},hill:[24,.0045,4,.02,.02],sm:60,crest:{d:0},
  sky:[0x2f86e0,0xcfe4f4],fog:[110,720],sun:[0xfff4e0,.95],hemi:[0xeaf4ff,0x7a7f70],ground:[0x93a879,0x6f8a5c],
  trees:{pine:.8,round:.2},td:.6,tuft:[0x8aa06a,0xa0a88a],tuftH:.8,flowers:0,rock:0xa8a49c,rockK:2,mtn:[0x8c9db0,0x99aabb],mtnH:1.5,snow:1,snowH:20,deco:'walls',offGrip:15,offV:22,offDrag:.45,
  desc:'Asfalto estrecho de montaña: horquillas en escalera y muros de piedra. Frena antes de girar.'},
 {id:'sue',name:'Suecia',sub:'Bosque nevado',surf:'nieve',len:4200,W:9.5,seed:5,rad:640,
  gen:{str:[60,220],ang:[20,80],r:[60,160],hp:.05,hr:21,sh:.1,lad:0,min:40},hill:[5,.009,1.5,.025,0],sm:30,crest:{d:2,h:[1,1.8]},
  sky:[0x8db8e6,0xf1e6dc],fog:[70,520],sun:[0xffd9a8,.8],hemi:[0xf4f8ff,0xbcc8d6],ground:[0xf2f6fa,0xdde6ef],
  trees:{snowpine:1},td:1.6,tuft:[0xffffff,0xe8eef5],tuftH:.7,flowers:0,rock:0xc5ccd4,rockK:.6,mtn:[0xc9d6e2,0xdde6ee],mtnH:1,snow:1,snowH:-99,deco:'snowbanks',offGrip:13,offV:22,offDrag:.5,
  desc:'Nieve compacta y poco agarre. Apóyate en los muros de nieve de los bordes.'},
 {id:'cer',name:'Cerdeña',sub:'Grava y piedra',surf:'arena',len:3500,W:7.5,seed:9,rad:520,
  gen:{str:[30,110],ang:[25,100],r:[35,100],hp:.1,hr:20,sh:.25,lad:0,min:38},hill:[10,.008,3,.03,0],sm:30,crest:{d:2,h:[1,1.8]},
  sky:[0x3d9be8,0xe7f1f5],fog:[100,640],sun:[0xfff2d6,1],hemi:[0xf0f8ff,0x9a8a60],ground:[0x9cab62,0x7d9150],
  trees:{olive:.8,round:.2},td:.8,tuft:[0x9aa05a,0xb8b070],tuftH:.9,flowers:.5,rock:0xc9c0ae,rockK:3,mtn:[0xa7b2b8,0xb8c0c2],mtnH:1,snow:0,deco:'rocks',offGrip:15,offV:22,offDrag:.45,
  desc:'Camino estrecho y técnico con rocas en los bordes. Curvas enlazadas sin descanso.'},
 {id:'ken',name:'Kenia',sub:'Safari',surf:'roja',len:5000,W:11,seed:2,rad:820,
  gen:{str:[100,320],ang:[15,60],r:[90,240],hp:.03,hr:22,sh:.08,lad:0,min:44},hill:[5,.006,1.5,.02,0],sm:40,crest:{d:3,h:[1.2,2.3]},
  sky:[0x5aa6dc,0xf2e2c4],fog:[120,780],sun:[0xffe6b0,1],hemi:[0xfff6e6,0xa08850],ground:[0xd8bf6a,0xc4a85a],
  trees:{acacia:1},td:.45,tuft:[0xd9c36a,0xc8b05a,0xe6d58a],tuftH:1.8,flowers:0,rock:0xa88a70,rockK:1,mtn:[0x8a8f88,0x9a9a8c],mtnH:.8,snow:0,deco:'none',offGrip:17,offV:32,offDrag:.3,
  desc:'Pistas anchas y rápidas en la sabana. Mucho polvo y mucha velocidad punta.'},
 {id:'gal',name:'Gales',sub:'Barro y niebla',surf:'barro',len:3800,W:8.5,seed:4,rad:560,
  gen:{str:[40,150],ang:[20,85],r:[45,130],hp:.08,hr:20,sh:.18,lad:0,min:38},hill:[9,.009,3,.026,0],sm:30,crest:{d:3,h:[1,2]},
  sky:[0x8a9aa8,0xc6ccd0],fog:[45,330],sun:[0xe8eef2,.55],hemi:[0xdde4ea,0x4f6a42],ground:[0x5f9a52,0x467f44],
  trees:{pine:.85,round:.15},td:1.9,tuft:[0x4f8a3e,0x6a9a48,0x7aa05a],tuftH:1,flowers:.2,rock:0x8a8a84,rockK:1,mtn:[0x7d8a92,0x8a959c],mtnH:1,snow:0,deco:'bales',offGrip:13,offV:20,offDrag:.5,
  desc:'Barro resbaladizo en un bosque cerrado y con niebla. Suavidad con el gas.'},
 // temporada 2
 {id:'por',name:'Portugal',sub:'Eucaliptos y saltos',surf:'grava',len:4000,W:8.5,seed:13,rad:600,
  gen:{str:[40,160],ang:[20,85],r:[45,140],hp:.08,hr:20,sh:.15,lad:0,min:38},hill:[12,.008,3,.03,0],sm:28,crest:{d:5,h:[1.4,2.6]},
  sky:[0x4a9fe6,0xe6eef2],fog:[90,600],sun:[0xfff0d0,.95],hemi:[0xeef6ff,0x7a8a50],ground:[0xa3b866,0x86a055],
  trees:{pine:.3,round:.7},td:1.2,tuft:[0x8aa858,0xa8b868,0x9cae60],tuftH:1.1,flowers:.4,rock:0xb0a490,rockK:1.2,mtn:[0x8c9cac,0x98a6b2],mtnH:1.1,snow:0,deco:'bales',offGrip:15,offV:24,offDrag:.42,
  desc:'Grava entre eucaliptos, saltos y público en las curvas. Ritmo alto y curvas enlazadas.'},
 {id:'cor',name:'Córcega',sub:'Diez mil curvas',surf:'asfalto',len:3600,W:7.5,seed:21,rad:500,
  gen:{str:[25,100],ang:[25,90],r:[30,95],hp:.18,hr:17,sh:.12,lad:.3,min:30},hill:[20,.005,4,.022,.015],sm:50,crest:{d:0},
  sky:[0x2a8ae6,0xd6ebf6],fog:[110,720],sun:[0xfff6e2,1],hemi:[0xeaf6ff,0x8a8460],ground:[0xa6ad6e,0x7f8f58],
  trees:{olive:.6,round:.4},td:.7,tuft:[0x98a060,0xb0aa72],tuftH:.8,flowers:.3,rock:0xb8afa0,rockK:2,mtn:[0x8ea2b4,0x9db0bf],mtnH:1.3,snow:0,deco:'walls',offGrip:15,offV:22,offDrag:.45,
  desc:'Asfalto estrecho que no para de girar, entre muros y olivos. Precisión antes que valentía.'},
 {id:'nor',name:'Noruega',sub:'Hielo y fiordos',surf:'nieve',len:4100,W:9,seed:17,rad:620,
  gen:{str:[50,200],ang:[20,80],r:[55,150],hp:.06,hr:21,sh:.12,lad:0,min:40},hill:[8,.008,2,.025,0],sm:30,crest:{d:4,h:[1.2,2.2]},
  sky:[0x5f8fd0,0xe8dccf],fog:[60,480],sun:[0xffc890,.75],hemi:[0xeef4ff,0xaab8c8],ground:[0xeef3f8,0xd6e0ea],
  trees:{snowpine:.85,birch:.15},td:1.3,tuft:[0xffffff,0xe2eaf2],tuftH:.7,flowers:0,rock:0xb8c2cc,rockK:.8,mtn:[0xb4c4d4,0xc8d4e0],mtnH:1.6,snow:1,snowH:-99,deco:'snowbanks',offGrip:13,offV:22,offDrag:.5,
  desc:'Hielo bajo un sol que no sube. Saltos sobre las crestas y muros de nieve para apoyarte.'},
 {id:'arg',name:'Argentina',sub:'Altiplano',surf:'arena',len:4600,W:9.5,seed:23,rad:720,
  gen:{str:[70,240],ang:[18,75],r:[60,180],hp:.05,hr:21,sh:.1,lad:0,min:42},hill:[14,.006,3,.02,0],sm:34,crest:{d:6,h:[1.6,3]},
  sky:[0x3a86d8,0xdcd6c6],fog:[130,820],sun:[0xfff0d0,.92],hemi:[0xf4eee2,0x8a7a52],ground:[0xb2a265,0x948452],
  trees:{round:.4,olive:.6},td:.3,tuft:[0xc8b46a,0xb0a060,0xd8c888],tuftH:1.6,flowers:.2,rock:0xa89c88,rockK:2,mtn:[0x9a8e88,0xa89c94],mtnH:2.1,snow:1,snowH:150,deco:'rocks',offGrip:15,offV:26,offDrag:.4,
  desc:'Pistas rápidas al pie de montañas enormes. Grandes saltos: llega recto y con el coche asentado.'},
 {id:'gre',name:'Grecia',sub:'Piedra y calor',surf:'arena',len:3400,W:7.5,seed:29,rad:500,
  gen:{str:[25,100],ang:[25,95],r:[30,95],hp:.12,hr:19,sh:.22,lad:0,min:36},hill:[12,.009,3,.03,0],sm:28,crest:{d:2,h:[1,1.8]},
  sky:[0x2f8ce0,0xe6dfd0],fog:[110,700],sun:[0xfff0cc,.92],hemi:[0xf6f0e4,0x947e54],ground:[0xae9f6a,0x928556],
  trees:{olive:1},td:.6,tuft:[0xb0a868,0xc8b878],tuftH:.9,flowers:.2,rock:0xd0c6b2,rockK:3.5,mtn:[0xb0a8a0,0xbeb6ae],mtnH:1.1,snow:0,deco:'walls',offGrip:14,offV:20,offDrag:.5,
  desc:'El tramo más duro: lento, roto y lleno de piedras. Cuida el coche y no te salgas.'},
 {id:'aus',name:'Australia',sub:'Bosque rojo',surf:'roja',len:4700,W:10,seed:31,rad:760,
  gen:{str:[80,260],ang:[15,65],r:[80,220],hp:.04,hr:22,sh:.1,lad:0,min:44},hill:[6,.007,2,.022,0],sm:36,crest:{d:4,h:[1.3,2.4]},
  sky:[0x2f86dc,0xe8dcc8],fog:[110,740],sun:[0xffe8b8,1],hemi:[0xfff4e2,0x8a7a48],ground:[0x9aa860,0x7f9050],
  trees:{round:.6,pine:.2,acacia:.2},td:1,tuft:[0xa0a058,0xb8b070,0x8c9650],tuftH:1.2,flowers:.3,rock:0xa8806a,rockK:1,mtn:[0x8a8a84,0x9a968c],mtnH:.8,snow:0,deco:'none',offGrip:16,offV:28,offDrag:.35,
  desc:'Tierra roja muy rápida entre eucaliptos. Grava suelta encima: frena antes de lo que crees.'}
];
// Rallies por país: cada tramo original es el tramo 1 de su rally. Los nuevos van DETRÁS, para no mover
// los índices de los 12 originales ni el reto diario (sale de los NBD primeros).
for(const s of STAGES){s.rally=s.id;s.leg=1}
const NEW=[
 {id:'mex',name:'México',sub:'Montaña seca',surf:'roja',len:4400,W:9,seed:37,rad:680,
  gen:{str:[50,180],ang:[20,80],r:[50,150],hp:.07,hr:20,sh:.14,lad:.1,min:40},hill:[16,.006,3.5,.024,.005],sm:32,crest:{d:3,h:[1.2,2.2]},
  sky:[0x3f93e0,0xf0dcc0],fog:[120,760],sun:[0xffe8b0,1],hemi:[0xfff2dc,0x9a7a4a],ground:[0xc8a46a,0xb08a54],
  trees:{cactus:.6,round:.4},td:.5,tuft:[0xc0a860,0xa89858,0xd4bc78],tuftH:1.2,flowers:.1,rock:0xb89878,rockK:2,mtn:[0x9a8478,0xaa9486],mtnH:1.5,snow:0,deco:'rocks',offGrip:15,offV:24,offDrag:.42,
  desc:'Tierra suelta en la montaña seca, entre cactus. Hace calor y el polvo no deja ver: memoriza las curvas.'},
 {id:'jpn',name:'Japón',sub:'Bosque de montaña',surf:'asfalto',len:3800,W:7.5,seed:41,rad:520,
  gen:{str:[30,120],ang:[25,95],r:[32,100],hp:.2,hr:17,sh:.14,lad:.35,min:30},hill:[22,.005,4,.021,.018],sm:55,crest:{d:0},
  sky:[0x5a9ad8,0xdfe8ee],fog:[80,560],sun:[0xfff2e0,.85],hemi:[0xe8f2fa,0x5a7a50],ground:[0x6a9a5a,0x507e48],
  trees:{pine:.7,round:.3},td:1.8,tuft:[0x5f9a4a,0x78a85a],tuftH:.9,flowers:.2,rock:0x9a9a92,rockK:1.2,mtn:[0x6f8a80,0x7e988e],mtnH:1.4,snow:0,deco:'walls',offGrip:15,offV:22,offDrag:.45,
  desc:'Asfalto estrecho y sinuoso en un bosque muy cerrado. Horquillas en cadena: frena recto y gira corto.'},
 {id:'est',name:'Estonia',sub:'Grava y saltos',surf:'grava',len:4600,W:9.5,seed:43,rad:700,
  gen:{str:[70,240],ang:[15,65],r:[70,190],hp:.02,hr:21,sh:.1,lad:0,min:42},hill:[5,.012,2.5,.03,0],sm:24,crest:{d:9,h:[1.8,3.2]},
  sky:[0x5a9ee0,0xdbe9f2],fog:[90,600],sun:[0xfff0d0,.85],hemi:[0xe6f4ff,0x5e8a4c],ground:[0x86b866,0x5a9656],
  trees:{pine:.5,birch:.5},td:1.5,tuft:[0x72aa4c,0x8ac05c],tuftH:1,flowers:.6,rock:0x9c988e,rockK:.8,mtn:[0x86a0ae,0x92aab6],mtnH:.6,snow:0,deco:'bales',offGrip:16,offV:26,offDrag:.38,
  desc:'La grava más rápida del calendario, con saltos enormes. Llega recto a cada cresta y no levantes.'},
 {id:'cat',name:'Cataluña',sub:'Asfalto y viñedos',surf:'asfalto',len:4000,W:8.5,seed:47,rad:580,
  gen:{str:[50,170],ang:[20,85],r:[45,140],hp:.1,hr:18,sh:.12,lad:.15,min:34},hill:[14,.006,3,.022,.01],sm:45,crest:{d:0},
  sky:[0x3a92e2,0xe2ecf2],fog:[110,720],sun:[0xfff2d8,.95],hemi:[0xeef6ff,0x8a8a58],ground:[0xa8a86a,0x8a9058],
  trees:{pine:.5,olive:.5},td:.8,tuft:[0x9aa060,0xb0ac70],tuftH:.8,flowers:.3,rock:0xb8ac98,rockK:1.5,mtn:[0x8e9eae,0x9caaba],mtnH:1.1,snow:0,deco:'walls',offGrip:15,offV:22,offDrag:.45,
  desc:'Asfalto ancho y rápido entre viñedos y pinos. Curvas largas: busca la trazada y mantén la velocidad.'}
];
for(const s of NEW){s.rally=s.id;s.leg=1;STAGES.push(s)}
// tramos 2 y 3: mismo paisaje con otro trazado. El 2 es corto y técnico; el 3, largo y rápido
const r100=v=>Math.round(v/100)*100,clampLen=v=>Math.min(6000,Math.max(3000,r100(v)));
function variant(b,leg){const g=Object.assign({},b.gen),t2=leg===2;
 if(t2){g.hp=Math.min(.35,g.hp*1.3);g.sh=Math.min(.35,g.sh*1.3)}else g.str=g.str.map(v=>Math.round(v*1.25));
 const len=clampLen(b.len*(t2?.78:1.18));
 return Object.assign({},b,{id:b.id+leg,leg,rally:b.id,seed:b.seed*31+leg*977,len,rad:Math.round(b.rad*Math.sqrt(len/b.len)),gen:g,
  sub:'Tramo '+leg+' · '+(t2?'Corto y técnico':'Largo y rápido'),
  desc:(t2?'Más corto y con más curvas. ':'Más largo y con más rectas. ')+b.desc})}
for(const b of STAGES.slice())STAGES.push(variant(b,2),variant(b,3));
const RALLIES=STAGES.filter(s=>s.leg===1).map(b=>({id:b.id,name:b.name,stages:[b.id,b.id+'2',b.id+'3']}));
function daily(DKEY){let h=DKEY;h=Math.imul(h^h>>>16,0x45d9f3b);h=Math.imul(h^h>>>16,0x45d9f3b);h=(h^h>>>16)>>>0;
 const b=STAGES[h%NBD];return Object.assign({},b,{id:'d'+DKEY,daily:true,base:b,name:'Tramo del día',seed:1000+(h>>>4)%900000,
  len:Math.round(b.len*(.78+((h>>>9)%25)/100)/100)*100,sub:'Paisaje de '+b.name,desc:'Un trazado nuevo cada día, el mismo para todos. '+b.desc})}
// generador de trazado punto a punto (determinista por tramo)
function genPath(st,minK=1){const g=st.gen,STP=6,MIN=g.min*minK,skip=Math.ceil(240/STP);
 for(let att=0;att<400;att++){
  let s=(st.seed*7919+att*104729+1)%2147483647;const R=()=>(s=s*16807%2147483647)/2147483647;
  const P=[[0,0]],hash=new Map(),key=(a,b)=>a*100003+b;
  const addH=(k,px,pz)=>{const kk=key(Math.floor(px/40),Math.floor(pz/40));(hash.get(kk)||hash.set(kk,[]).get(kk)).push(k)};addH(0,0,0);
  // lejos (más de 240 m atrás): separación mínima MIN. Cerca (entre 40 y 240 m atrás) basta con no pisarse: así una horquilla
  // seguida de otra curva al mismo lado no hace un bucle que cruza la carretera por encima de sí misma
  const NEAR=Math.max(18,st.W*2.2);
  const clear=(px,pz,lim,lim2)=>{const cx=Math.floor(px/40),cz=Math.floor(pz/40);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=hash.get(key(cx+a,cz+b));if(!L)continue;for(const k of L){if(k>lim2)continue;const dx=px-P[k][0],dz=pz-P[k][1],m=k>lim?NEAR:MIN;if(dx*dx+dz*dz<m*m)return false}}return true};
  const arc=(a,r)=>{const n=Math.max(1,Math.ceil(Math.abs(a)*r/STP));return Array(n).fill(a/n)};
  const strt=L=>Array(Math.ceil(L/STP)).fill(0).map(()=>(R()-.5)*.004);
  let x=0,z=0,h=R()*6.283,len=0,fails=0,first=true,pend=null;
  while(len<st.len){let dhs;
   if(first){dhs=strt(170)}
   else if(len>st.len-240){dhs=strt(250)}
   else if(pend){dhs=pend;pend=null}
   else{const r=R(),d=Math.hypot(x,z),toC=wrapA(Math.atan2(-x,-z)-h);
    let sg=R()<.5?1:-1;if(d>st.rad*.55&&R()<.85)sg=Math.sign(toC)||1;
    if(r<g.hp){dhs=arc(sg*(150+R()*32)*D2R,g.hr+R()*3);if(R()<g.lad)pend=strt(55+R()*70).concat(arc(-sg*(155+R()*25)*D2R,g.hr+R()*3))}
    else if(r<g.hp+g.sh){const a=(25+R()*35)*D2R,rr=30+R()*30;dhs=arc(sg*a,rr).concat(arc(-sg*a,rr))}
    else if(r<g.hp+g.sh+.33)dhs=strt(g.str[0]+R()*(g.str[1]-g.str[0]));
    else dhs=arc(sg*(g.ang[0]+R()*(g.ang[1]-g.ang[0]))*D2R,g.r[0]+R()*(g.r[1]-g.r[0]))}
   let px=x,pz=z,ph=h,ok=true;const np=[];
   for(const dh of dhs){ph+=dh;px+=Math.sin(ph)*STP;pz+=Math.cos(ph)*STP;const n0=P.length+np.length;if(!clear(px,pz,n0-skip,n0-Math.ceil(40/STP))){ok=false;break}np.push([px,pz])}
   if(!ok){pend=null;if(++fails>40)break;continue}
   fails=0;for(const p of np){P.push(p);addH(P.length-1,p[0],p[1])}x=px;z=pz;h=ph;len+=np.length*STP;first=false}
  if(len>=st.len)return P}
 return minK>.5?genPath(st,minK*.8):null}

return {stages:STAGES,rallies:RALLIES,genPath,daily,day}
})();
