// Progresión del juego completo: calendario de rallies, coches que se abren, temporadas y licencia.
// Funciones puras sobre un estado {scores, bought, grand}; quien llama lo guarda (localStorage).
// scores[idTramo] = 1 (meta) a 4 (oro), como la carrera antigua. bought = comprado en la tienda del móvil.
// grand = heredado de la carrera antigua de 12 tramos, para no quitar nada a quien ya jugaba.
globalThis.RallyProgress=(()=>{
const {rallies}=globalThis.RallyRoutes;
const CALENDAR=['fin','mon','sue','mex','por','cer','ken','est','gre','gal','cat','arg','nor','cor','jpn','aus'];
const START_CARS=['chispa','trueno','clasico'];
const CAR_ORDER=['pulga','lince','halcon','bisonte','cometa','ciclon','granizo','relampago','furia'];
const SEASONS=[['fin','mon','sue','mex'],['por','cer','ken','est'],['gre','gal','cat','arg'],['nor','cor','jpn','aus']];
const DEMO_RALLIES=['fin','mon','sue'];
const OLD_ORDER=['fin','mon','sue','cer','ken','gal','por','cor','nor','arg','gre','aus'];
const LICENCES=[[13,'Élite'],[9,'Internacional'],[6,'Nacional'],[3,'Regional'],[0,'Local']];
const stagesOf=id=>rallies.find(r=>r.id===id)?.stages||[];
const rallyOfStage=id=>rallies.find(r=>r.stages.includes(id))?.id;

const empty=()=>({scores:{},bought:{cars:[],rallies:[]},grand:{cars:[],rallies:[]}});
const rallyDone=(s,id)=>{const st=stagesOf(id);return st.length>0&&st.every(k=>s.scores[k]>0)};
const doneCount=s=>CALENDAR.filter(id=>rallyDone(s,id)).length;
function rallyOpen(s,id,{demo=false}={}){
 if(demo)return DEMO_RALLIES.includes(id);
 const k=CALENDAR.indexOf(id);if(k<0)return false;
 return k===0||rallyDone(s,CALENDAR[k-1])||s.bought.rallies.includes(id)||s.grand.rallies.includes(id)}
const stageOpen=(s,id,o)=>{const r=rallyOfStage(id);return !!r&&rallyOpen(s,r,o)};
function carOpen(s,id,{demo=false}={}){
 if(START_CARS.includes(id))return true;
 if(demo)return false;
 const k=CAR_ORDER.indexOf(id);
 return (k>=0&&k<doneCount(s))||s.bought.cars.includes(id)||s.grand.cars.includes(id)}
const seasonOpen=(s,k,o)=>!!SEASONS[k]&&SEASONS[k].every(id=>rallyOpen(s,id,o));
function careerNext(s,o){
 for(const id of CALENDAR){if(!rallyOpen(s,id,o)||rallyDone(s,id))continue;return stagesOf(id).find(k=>!(s.scores[k]>0))}
 return null}
const stars=s=>Object.values(s.scores).reduce((a,v)=>a+Math.max(0,(v|0)-1),0);
const licence=s=>{const n=doneCount(s);return LICENCES.find(([m])=>n>=m)[1]};
function hint(kind,id,names){
 if(kind==='rally'){const k=CALENDAR.indexOf(id);return k>0?'Termina el rally de '+(names[CALENDAR[k-1]]||CALENDAR[k-1]):''}
 const k=CAR_ORDER.indexOf(id);return k<0?'':'Termina '+(k+1)+(k?' rallies':' rally')}
function migrate(tour1,recCarIds){
 const s=empty();
 (Array.isArray(tour1)?tour1:[]).forEach((v,i)=>{if(OLD_ORDER[i]&&[1,2,3,4].includes(v)){s.scores[OLD_ORDER[i]]=v;s.grand.rallies.push(OLD_ORDER[i])}});
 s.grand.cars=[...new Set((recCarIds||[]).filter(Boolean))];
 return s}
// lee un estado guardado y lo deja con la forma correcta (datos de localStorage: pueden venir rotos)
function clean(raw){
 const s=empty();if(!raw||typeof raw!=='object')return s;
 for(const [k,v] of Object.entries(raw.scores||{}))if(rallyOfStage(k)&&[1,2,3,4].includes(v))s.scores[k]=v;
 for(const g of ['bought','grand'])for(const t of ['cars','rallies'])if(Array.isArray(raw[g]?.[t]))s[g][t]=raw[g][t].filter(x=>typeof x==='string');
 return s}
return {CALENDAR,START_CARS,CAR_ORDER,SEASONS,DEMO_RALLIES,empty,clean,rallyDone,doneCount,rallyOpen,stageOpen,carOpen,seasonOpen,careerNext,stars,licence,hint,migrate,rallyOfStage}
})();
