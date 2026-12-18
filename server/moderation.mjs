// Filtro de apodos. Lo usan el servidor y las pruebas de Node.
// La lista no pretende ser completa: la completan las denuncias de los jugadores.
export const HIDDEN_ALIAS='Piloto';

const LEET={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'};
export function normalize(alias){
 return String(alias).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
  .replace(/[013457]/g,d=>LEET[d]).replace(/[_\-\s.]/g,'')
}

// Ofensivas en cualquier parte del apodo
const ANYWHERE=[
 // español
 'puta','puto','cabron','gilipollas','mierda','joder','follar','maricon','zorra','pendejo','verga','chinga',
 'subnormal','retrasad','negrata','sudaca','mongolo','pajiller','panocha','malparid','hijueputa',
 // inglés
 'fuck','shit','bitch','whore','slut','nigger','nigga','faggot','retard','rapist','pussy','penis','vagina',
 'asshole','bastard','wank','porn','hitler','kkk',
 // italiano, portugués, francés, alemán, sueco y finés
 'cazzo','vaffanculo','stronzo','puttana','caralho','buceta','merda','merde','putain','salope','connard',
 'encule','scheisse','fotze','hurensohn','wichser','arschloch','fitta','javla','vittu'
];
// Cortas o ambiguas: solo si son el apodo entero (con o sin números al final)
const WHOLE=['culo','cono','polla','marica','mamon','hdp','fck','pene','ass','cul','cunt','cock','dick','rape',
 'sex','nazi','twat','troia','porra','viado','kuk','paska'];
// Palabras normales que contienen una de la lista
const ALLOW=['computa','computo','diputa','disputa','imputa','amputa','reputa','vergara','sputa','wankel'];

// Variantes del apodo que se comprueban: v leída como u (Fvck) y letras repetidas juntadas (Shiiit).
// Las listas no se juntan: «cazzo» juntado sería «cazo» y rechazaría a «Cazorla».
const squeeze=s=>s.replace(/(.)\1+/g,'$1');
export function offensive(alias){
 const full=normalize(alias),bare=normalize(String(alias).replace(/[0-9]+$/,''));
 const forms=new Set();
 for(const f of [full,bare])for(const g of [f,f.replace(/v/g,'u')])forms.add(g).add(squeeze(g));
 for(const f of forms){
  if(WHOLE.includes(f))return true;
  let s=f;for(const w of ALLOW)s=s.split(w).join('·');
  if(ANYWHERE.some(w=>s.includes(w)))return true
 }
 return false
}
