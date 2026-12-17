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
const WHOLE=['culo','cono','polla','marica','mamon','concha','hdp','pene','ass','cul','cunt','cock','dick','rape',
 'sex','nazi','twat','troia','porra','viado','kuk','paska'];
// Palabras normales que contienen una de la lista
const ALLOW=['computa','computo','diputa','disputa','imputa','amputa','reputa','vergara','sputa'];

export function offensive(alias){
 const full=normalize(alias),bare=normalize(String(alias).replace(/[0-9]+$/,''));
 if(WHOLE.includes(full)||WHOLE.includes(bare))return true;
 let s=full;for(const w of ALLOW)s=s.split(w).join('·');
 return ANYWHERE.some(w=>s.includes(w))
}
