// Cada instalación mantiene una clave aleatoria privada. Solo se muestra el código público.
function createBoards({base,stages,cars,current,open,back,race}){
 const $=id=>document.getElementById(id);
 const storage='easyrally.pilot.v1',modes=['Arcade','Sport','Pro'];
 let profile=null,currentRun=null,pending=0,from='home';
 try{profile=JSON.parse(localStorage.getItem(storage))}catch{}
 const time=ms=>Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0');
 const api=async(op,data)=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  try{
   const response=await fetch(base+'api/v1/'+op,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'omit',cache:'no-store',signal:controller.signal,body:JSON.stringify(data)});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error();
   const value=await response.json();
   if(!response.ok)throw Error(value.error||'');
   return value
  }catch(e){throw Error(e.message&&e.name==='Error'?e.message:'Clasificaciones sin conexión. Puedes seguir jugando en local.')}
  finally{clearTimeout(timer)}
 };
 const option=(select,text,value)=>$(select).add(new Option(text,value));
 const label=new Intl.DisplayNames(['es'],{type:'region'});
 const regions='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
 option('countryFilter','Mundial','');option('countryFilter','Amigos','friends');
 option('pilotCountry','Elige país','');
 for(const c of regions.sort((a,b)=>label.of(a).localeCompare(label.of(b),'es'))){
  option('pilotCountry',label.of(c),c);option('countryFilter',label.of(c),c)
 }
 option('stageFilter','Liga mensual · 12 tramos','league');
 for(const s of stages)option('stageFilter',s.daily?'Diario · '+s.base.name:s.name,s.id);
 for(const m of modes)option('modeFilter',m,m);
 option('carFilter','Todos los coches','');
 for(const c of cars)option('carFilter',c.name,c.id);
 function drawProfile(){
  $('pilotSummary').textContent=profile?profile.alias+' · '+profile.id+' · '+(profile.active?'Competición online':'Solo local'):'Activar piloto online';
  $('pilotAlias').value=profile?.alias||'';$('pilotCountry').value=profile?.country||'';
  $('pilotFriends').value=profile?.friends.join(' ')||'';
  $('pauseOnline').hidden=!profile?.active;$('erasePilot').hidden=!profile;
  $('myCountry').hidden=!profile;$('myCountry').textContent=profile?label.of(profile.country):'';
  $('savePilot').textContent=profile?'Guardar y activar':'Crear piloto y activar'
 }
 function persist(p){
  if(p)localStorage.setItem(storage,JSON.stringify(p));else localStorage.removeItem(storage);
  profile=p;drawProfile()
 }
 const message=t=>$('boardInfo').textContent=t;
 const warning=t=>$('pilotError').textContent=t;
 $('savePilot').onclick=async()=>{
  const friends=[...new Set($('pilotFriends').value.toUpperCase().split(/[\s,]+/).filter(Boolean))];
  if(friends.length>30||friends.some(c=>!/^[A-F0-9]{12}$/.test(c)))return warning('Introduce hasta 30 códigos de 12 caracteres.');
  const alias=$('pilotAlias').value.trim(),country=$('pilotCountry').value;
  if(!country||!/^([\p{L}\p{N}_-]){3,18}$/u.test(alias))return warning('Elige país y un alias de 3 a 18 letras, números o guiones.');
  const key=profile?.key||Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
  $('savePilot').disabled=true;warning('Guardando…');
  try{
   localStorage.setItem(storage+'.check','1');localStorage.removeItem(storage+'.check');
   const {id}=await api('profile',{key,alias,country});
   persist({id,key,alias,country,friends,active:true});warning('');$('pilotForm').open=false;refresh()
  }catch(e){warning(e.message)}finally{$('savePilot').disabled=false}
 };
 $('pauseOnline').onclick=()=>{persist({...profile,active:false});warning('Los nuevos tiempos se quedarán en este dispositivo.')};
 $('erasePilot').onclick=async()=>{
  if(!profile||!confirm('¿Eliminar tu perfil online, tus tiempos públicos y fantasmas? Tus récords locales se conservan.'))return;
  try{await api('remove',{key:profile.key});persist(null);warning('Perfil eliminado.');refresh()}catch(e){warning(e.message)}
 };
 function filters(){
  const scope=$('countryFilter').value;
  return {stage:$('stageFilter').value,mode:$('modeFilter').value,car:$('carFilter').value,
   country:scope==='friends'?'':scope,friends:scope==='friends'?profile?.friends||[]:null,key:profile?.key}
 }
 async function refresh(){
  const seq=++pending,opts=filters(),league=opts.stage==='league';
  const list=$('boardRows');list.replaceChildren();$('myPosition').textContent='';
  if(opts.friends&&!profile)return message('Crea un piloto y añade los códigos de tus amigos.');
  message('Consultando tiempos…');
  try{
   const {rows,mine,month}=await api('board',opts);
   if(seq!==pending)return;
   message(league?month+' UTC · Hasta 1.000 puntos por tramo según tu distancia al mejor tiempo del filtro.':
    'Mejor tiempo de cada piloto · '+(opts.stage.startsWith('d')?'Reinicio a las 00:00 UTC':'Pulsa un tiempo para correr contra su fantasma.'));
   if(!rows.length)return message('Sin registros en este filtro. Sé el primero en marcar un tiempo.');
   if(rows[0].total>50)$('boardInfo').textContent+=' Se muestran los 50 primeros y tu posición.';
   if(mine){
    const gap=league?mine.prev-mine.points:mine.ms-mine.prev;
    $('myPosition').textContent='Tu puesto · '+mine.pos+' de '+mine.total+(mine.prev&&gap>0?' · A '+(league?gap+' puntos':(gap/1000).toFixed(3)+' s')+' del anterior':'')
   }
   for(const r of rows){
    const row=document.createElement(league?'div':'button');row.className='pilotRow'+(r.id===profile?.id?' mine':'');
    const driver=document.createElement('span'),sub=document.createElement('small'),score=document.createElement('b');
    driver.textContent=r.alias+' · '+r.country;sub.textContent=league?r.stages+'/12 tramos':cars.find(c=>c.id===r.car).name+' · '+r.id;
    score.textContent=league?r.points+' pts':time(r.ms);driver.append(sub);
    row.append('#'+r.pos,driver,score);list.append(row);
    if(!league)row.onclick=async()=>{
     const ticket=++pending;
     message('Cargando fantasma de '+r.alias+'…');
     try{
      const data=await api('ghost',{stage:opts.stage,car:r.car,mode:opts.mode,rival:r.id});
      if(ticket!==pending)return;
      if(!Array.isArray(data.trace)||!data.trace.every(Number.isFinite))throw Error('Fantasma no disponible');
      race(opts.stage,r.car,opts.mode,data.trace,r.alias)
     }catch(e){if(ticket===pending)message(e.message)}
    }
   }
  }catch(e){if(seq===pending)message(e.message)}
 }
 for(const id of ['stageFilter','modeFilter','carFilter','countryFilter'])$(id).onchange=refresh;
 $('myCountry').onclick=()=>{$('countryFilter').value=profile.country;refresh()};
 $('reloadBoard').onclick=refresh;
 function show(origin){
  from=origin;drawProfile();open();
  const c=current();$('stageFilter').value=c.stage;$('modeFilter').value=c.mode;
  $('carFilter').value='';$('countryFilter').value='';refresh()
 }
 $('boardsOpen').onclick=()=>show('home');
 $('boardsBack').onclick=()=>{pending++;back(from)};
 function start(){
  currentRun=null;
  if(!profile?.active)return;
  const opts={...current(),key:profile.key};
  currentRun={opts,ready:api('start',opts).catch(()=>null)}
 }
 async function finish(ms,sp,trace){
  const run=currentRun;currentRun=null;
  const el=document.createElement('div');el.className='sectorGoal';
  const link=document.createElement('button');link.className='mini';link.textContent='Clasificaciones';link.onclick=()=>show('res');
  const note=document.createElement('p');el.append(note,link);$('res').append(el);
  if(!run){note.textContent='Tiempo local · Activa tu piloto para competir online.';return}
  note.textContent='Validando tiempo…';
  try{
   const ready=await run.ready;if(!ready)throw Error('Sin conexión en la salida. Tiempo solo local.');
   const {world,national,vehicle}=await api('finish',{...run.opts,ticket:ready.ticket,ms,sp,trace});
   note.textContent=run.opts.mode+' · '+(world.ms<ms?'Tu récord · ':'')+'Mundial #'+world.pos+' · '+profile.country+' #'+national.pos+' · Coche #'+vehicle.pos+
    (world.prev&&world.ms>world.prev?' · A '+((world.ms-world.prev)/1000).toFixed(3)+' s del anterior':'')
  }catch(e){note.textContent=e.message}
 }
 return {start,finish}
}
