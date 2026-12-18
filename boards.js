// Cada instalación mantiene una clave aleatoria privada. Solo se muestra el código público.
function createBoards({site,base,stages,cars,current,open,back,race,settings}){
 const $=id=>document.getElementById(id);
 // la liga mensual cuenta el tramo 1 de cada rally (id de 3 letras), como el servidor
 const LEAGUE_N=stages.filter(s=>/^[a-z]{3}$/.test(s.id)).length;
 const storage='easyrally.pilot.v1',modes=['Arcade','Sport','Pro'];
 let profile=null,currentRun=null,pending=0,from='home';
 try{profile=JSON.parse(localStorage.getItem(storage))}catch{}
 const time=ms=>Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0');
 const OFFLINE='Clasificaciones sin conexión. Puedes seguir jugando en local.';
 const api=async(op,data)=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  try{
   const response=await fetch(base+'api/v1/'+op,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'omit',cache:'no-store',signal:controller.signal,body:JSON.stringify(data)});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error();
   const value=await response.json();
   if(!response.ok)throw Error(value.error||'');
   return value
  }catch(e){throw Error(e.message&&e.name==='Error'?e.message:OFFLINE)}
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
 option('stageFilter','Liga mensual · '+LEAGUE_N+' tramos','league');
 for(const s of stages)option('stageFilter',s.daily?'Diario · '+s.base.name:s.name+' · Tramo '+s.leg,s.id);
 for(const m of modes)option('modeFilter',m,m);
 option('carFilter','Todos los coches','');
 for(const c of cars)option('carFilter',c.name,c.id);
 function drawProfile(){
  $('pilotSummary').textContent=profile?'Piloto: '+profile.alias+' · '+label.of(profile.country)+' · '+(profile.active?(profile.id?'Código '+profile.id:'Pendiente de publicar'):'Solo local')+' — Cambiar en Ajustes ›':'Elige tu apodo para competir ›';
  $('pilotAlias').value=profile?.alias||'';$('pilotCountry').value=profile?.country||'';
  $('pauseOnline').hidden=!profile?.active;$('erasePilot').hidden=!profile;
  $('myCountry').hidden=!profile;$('myCountry').textContent=profile?label.of(profile.country):'';
  $('savePilot').textContent=profile&&!profile.active?'Volver a competir':'Guardar'
 }
 function persist(p){
  if(p)localStorage.setItem(storage,JSON.stringify(p));else localStorage.removeItem(storage);
  profile=p;drawProfile()
 }
 const dialog=$('firstPilot'),countrySelect=$('pilotCountry');
 let localOnly=false,resume=null,suggestion=null;
 try{localOnly=localStorage.getItem(storage+'.local')==='1'}catch{}
 const byLanguage=()=>{
  for(const l of navigator.languages||[navigator.language]){
   const r=/[-_]([A-Za-z]{2})$/.exec(l||'')?.[1]?.toUpperCase();if(regions.includes(r))return r
  }
  return null
 };
 async function detectCountry(){
  suggestion??=api('country',{}).then(r=>r.country).catch(()=>null);
  let c=await suggestion;
  if(!regions.includes(c)){suggestion=null;c=byLanguage()}
  return c
 }
 async function suggestCountry(){
  if(profile||countrySelect.value)return;
  const c=await detectCountry();
  if(!profile&&!countrySelect.value&&c)countrySelect.value=c
 }
 drawProfile();suggestCountry();
 function openDialog(next){
  if(dialog.open)return;
  resume=next;drawProfile();warning('');dialog.classList.remove('needCountry');
  $('pilotSlot').append($('pilotFields'));
  dialog.showModal();$('pilotAlias').focus();suggestCountry()
 }
 function askPilot(next){
  if(profile||localOnly||navigator.onLine===false)return false;
  if(!dialog.open)openDialog(next);
  return true
 }
 function continueRace(){
  dialog.close();$('pilotHome').append($('pilotFields'));
  const next=resume;resume=null;next()
 }
 $('localRace').onclick=()=>{
  if($('savePilot').disabled)return;
  localOnly=true;try{localStorage.setItem(storage+'.local','1')}catch{}
  continueRace()
 };
 dialog.oncancel=e=>{e.preventDefault();$('localRace').click()};
 $('pilotAlias').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('savePilot').click()}};
 const message=t=>$('boardInfo').textContent=t;
 const warning=t=>$('pilotError').textContent=t;
 $('savePilot').onclick=async()=>{
  const friends=profile?.friends||[];
  const alias=$('pilotAlias').value.trim();
  if(!countrySelect.value&&!profile){warning('Detectando tu país…');const c=await detectCountry();if(c&&!countrySelect.value)countrySelect.value=c}
  const country=countrySelect.value;
  if(!country){dialog.classList.add('needCountry');return warning('No hemos podido detectar tu país. Elígelo en la lista.')}
  if(!/^([\p{L}\p{N}_-]){3,18}$/u.test(alias))return warning('Elige un apodo de 3 a 18 letras, números o guiones.');
  const key=profile?.key||Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
  $('savePilot').disabled=true;warning('Guardando…');
  try{
   localStorage.setItem(storage+'.check','1');localStorage.removeItem(storage+'.check');
   // se guarda ya en el dispositivo: no se vuelve a preguntar aunque el servidor no conteste
   persist({...profile,id:profile?.id||null,key,alias,country,friends,active:true,synced:false})
  }catch{$('savePilot').disabled=false;return warning('Este navegador no permite guardar datos. Puedes jugar sin publicar.')}
  const fromDialog=dialog.open;
  if(fromDialog)continueRace();
  const ok=await sync();
  $('savePilot').disabled=false;
  if(!fromDialog){warning(ok?'Guardado.':syncError||'Guardado en este dispositivo. Se publicará en las clasificaciones cuando haya conexión.');refresh()}
 };
 // registra (o actualiza) el piloto en el servidor; se reintenta al arrancar, al correr y al volver la conexión
 let syncing=null,syncError='';
 function sync(){
  if(!profile?.active||profile.synced!==false)return Promise.resolve(!!profile?.active);
  return syncing??=(async()=>{
   const p=profile;
   try{
    const {id}=await api('profile',{key:p.key,alias:p.alias,country:p.country});
    syncError='';
    if(profile&&profile.key===p.key)persist({...profile,id,synced:profile.alias===p.alias&&profile.country===p.country?true:false});
    return true
   }catch(e){
    // el servidor rechaza el apodo (filtro o veto): se dice, en vez de prometer que se publicará
    syncError=e.message!==OFFLINE&&!e.message.startsWith('Demasiadas')?e.message:'';
    return false
   }
   finally{syncing=null}
  })()
 }
 sync();addEventListener('online',()=>sync());
 $('pauseOnline').onclick=()=>{persist({...profile,active:false});warning('Los nuevos tiempos se quedarán en este dispositivo.')};
 $('erasePilot').onclick=async()=>{
  if(!profile||!confirm('¿Eliminar tu perfil online, tus tiempos públicos y fantasmas? Tus récords locales se conservan.'))return;
  try{await api('remove',{key:profile.key});persist(null);warning('Perfil eliminado.');refresh()}catch(e){warning(e.message)}
 };
 const friendStatus=t=>$('friendStatus').textContent=t;
 const friendView=()=>$('countryFilter').value==='friends';
 const profileURL=()=>site+'?amigo='+profile.id;
 function drawFriends(){
  const active=friendView();
  $('friendsPanel').hidden=!active;
  $('boardTitle').textContent=active?'Clasificación de amigos':'Clasificaciones';
  $('friendCount').textContent='Mis amigos · '+(profile?.friends.length||0)+'/30';
  $('friendShare').hidden=!profile?.id;
  if(profile?.id){
   $('friendLink').value=profileURL();
   $('whatsappProfile').href='https://wa.me/?text='+encodeURIComponent('Añádeme en EasyRally y compara tus tiempos con los míos. '+profileURL())
  }
 }
 $('copyProfile').onclick=async()=>{
  try{await navigator.clipboard.writeText(profileURL());friendStatus('Enlace copiado.')}
  catch{const box=$('friendLink');box.hidden=false;box.select();friendStatus('Copia este enlace para compartirlo.')}
 };
 $('shareProfile').onclick=async()=>{
  if(!navigator.share)return $('copyProfile').click();
  try{await navigator.share({title:'EasyRally',text:'Añádeme en EasyRally',url:profileURL()})}
  catch(e){if(e.name!=='AbortError')$('copyProfile').click()}
 };
 function changeFriend(id,name,remove=false){
  if(!profile){
   $('friendCode').value=id;$('countryFilter').value='friends';refresh();return
  }
  const ids=profile.friends;
  if(id===profile.id&&!remove)return friendStatus('Ese es tu propio código.');
  if(!remove&&ids.includes(id))return friendStatus('Ya tienes a '+name+' en tu lista.');
  if(!remove&&ids.length>=30)return message('Ya tienes 30 amigos. Quita uno antes de añadir otro.');
  if(remove&&!confirm('¿Quitar a '+name+' de tus amigos?'))return;
  const friends=remove?ids.filter(c=>c!==id):[...ids,id];
  try{localStorage.setItem(storage,JSON.stringify({...profile,friends}))}
  catch{return message('No se pudo guardar la lista en este dispositivo.')}
  profile.friends=friends;
  if(friendView()){
   $('friendCode').value='';friendStatus(remove?'Has quitado a '+name+'.':name+' ya está en tu lista.');refresh()
  }
 }
 $('addFriend').onclick=async()=>{
  const id=$('friendCode').value.trim().toUpperCase();
  if(!profile)return openDialog(refresh);
  if(!/^[A-F0-9]{12}$/.test(id))return friendStatus('Introduce los 12 caracteres del código.');
  const owner=profile;
  $('addFriend').disabled=true;friendStatus('Buscando piloto…');
  try{
   const {pilots}=await api('friends',{ids:[id]});
   if(owner!==profile)return;
   if(!pilots.length)return friendStatus('No se ha encontrado ese piloto.');
   changeFriend(id,pilots[0].alias)
  }catch(e){friendStatus(e.message)}finally{$('addFriend').disabled=false}
 };
 $('friendCode').onkeydown=e=>{if(e.key==='Enter')$('addFriend').click()};
 // Bloqueo en este dispositivo: hasta 100 códigos que no se muestran en ninguna clasificación.
 // Va aparte del perfil para que también pueda bloquear quien juega sin publicar.
 const blockKey='easyrally.blocked.v1';
 let blocked=[];
 try{const b=JSON.parse(localStorage.getItem(blockKey));if(Array.isArray(b))blocked=b.filter(x=>/^[A-F0-9]{12}$/.test(x?.id)).slice(0,100)}catch{}
 const visible=rows=>createBoards.hide(rows,blocked.map(b=>b.id));
 function saveBlocked(next){
  try{localStorage.setItem(blockKey,JSON.stringify(next))}catch{return false}
  blocked=next;drawBlocked();return true
 }
 function drawBlocked(){
  const list=$('blockedList');list.replaceChildren();$('blockedBox').hidden=!blocked.length;
  for(const b of blocked){
   const item=document.createElement('li'),name=document.createElement('span'),undo=document.createElement('button');
   name.textContent=b.alias+' · '+b.id;undo.className='mini';undo.textContent='Desbloquear';
   undo.setAttribute('aria-label','Desbloquear a '+b.alias+' · '+b.id);
   undo.onclick=()=>{saveBlocked(blocked.filter(x=>x.id!==b.id));$('blockedList').querySelector('button')?.focus()};
   item.append(name,undo);list.append(item)
  }
 }
 drawBlocked();
 function closeMenus(){
  for(const m of document.querySelectorAll('#boardRows .pilotMenu')){m.previousElementSibling?.querySelector('.pilotMore')?.setAttribute('aria-expanded','false');m.remove()}
 }
 function pilotMenu(line,more,r){
  const wasOpen=line.nextElementSibling?.classList.contains('pilotMenu');
  closeMenus();if(wasOpen)return more.focus();
  const menu=document.createElement('div'),note=document.createElement('p'),report=document.createElement('button'),block=document.createElement('button');
  menu.className='pilotMenu';menu.setAttribute('role','group');menu.setAttribute('aria-label','Opciones de '+r.alias);
  note.setAttribute('role','status');report.className=block.className='mini';
  report.textContent='Denunciar apodo';block.textContent='Bloquear';
  report.onclick=async()=>{
   if(!profile?.active||!profile.id)return note.textContent='Activa tu perfil online para denunciar.';
   if(!confirm('¿Denunciar el apodo «'+r.alias+'»? Si varios pilotos lo denuncian, dejará de mostrarse.'))return;
   report.disabled=true;
   try{await api('report',{key:profile.key,target:r.id});note.textContent='Gracias. Lo revisaremos.'}
   catch(e){note.textContent=e.message;report.disabled=false}
  };
  block.onclick=()=>{
   if(blocked.length>=100)return note.textContent='Ya tienes 100 pilotos bloqueados. Desbloquea alguno en Ajustes › Piloto.';
   if(!confirm('¿Bloquear a '+r.alias+'? Dejarás de ver su apodo y sus tiempos en este dispositivo. Puedes desbloquearlo en Ajustes › Piloto.'))return;
   if(!saveBlocked([...blocked.filter(b=>b.id!==r.id),{id:r.id,alias:r.alias}]))return note.textContent='No se pudo guardar en este dispositivo.';
   menu.remove();line.remove();message(r.alias+' bloqueado. Puedes desbloquearlo en Ajustes › Piloto.')
  };
  menu.append(report,block,note);line.after(menu);more.setAttribute('aria-expanded','true');report.focus()
 }
 function appendPilot(list,row,r){
  const line=document.createElement('div');line.className='pilotLine';line.append(row);
  if(r.id!==profile?.id){
   const saved=profile?.friends.includes(r.id),remove=saved&&friendView();
   const action=document.createElement('button');action.className='friendAction';
   action.textContent=remove?'−':saved?'✓':'+';
   action.disabled=saved&&!remove;
   action.title=(remove?'Quitar de amigos a ':saved?'Ya es tu amigo · ':'Añadir a amigos a ')+r.alias;
   action.setAttribute('aria-label',action.title);
   action.onclick=()=>{changeFriend(r.id,r.alias,remove);if(!friendView()&&profile?.friends.includes(r.id)){action.disabled=true;action.textContent='✓';action.title='Ya es tu amigo · '+r.alias;action.setAttribute('aria-label',action.title)}};
   const more=document.createElement('button');more.className='pilotMore';more.textContent='⋯';
   more.title='Más opciones · '+r.alias;more.setAttribute('aria-label',more.title);more.setAttribute('aria-expanded','false');
   more.onclick=()=>pilotMenu(line,more,r);
   line.append(action,more)
  }
  list.append(line)
 }
 function invitation(){
  const id=new URLSearchParams(location.search).get('amigo')?.toUpperCase();
  if(!id||!/^[A-F0-9]{12}$/.test(id))return;
  show('home',true);$('friendCode').value=id;
  friendStatus(id===profile?.id?'Este es tu código.':profile?.friends.includes(id)?'Ya tienes a este piloto en tu lista.':'Invitación recibida. Pulsa Añadir para confirmar.')
 }
 function filters(){
  const scope=$('countryFilter').value;
  return {stage:$('stageFilter').value,mode:$('modeFilter').value,car:$('carFilter').value,
   country:scope==='friends'?'':scope,friends:scope==='friends'?profile?.friends||[]:null,key:profile?.key}
 }
 async function refresh(){
  const seq=++pending,opts=filters(),league=opts.stage==='league';
  const list=$('boardRows');list.replaceChildren();$('myPosition').textContent='';
  drawFriends();
  if(opts.friends&&!profile){
   openDialog(refresh);return message('Elige tu apodo para añadir amigos y comparar tiempos.')
  }
  message('Consultando tiempos…');
  try{
   const {rows,mine,month}=await api('board',opts);
   if(seq!==pending)return;
   message(league?month+' UTC · Hasta 1.000 puntos por tramo según tu distancia al mejor tiempo del filtro.':
    'Mejor tiempo de cada piloto · '+(opts.stage.startsWith('d')?'Reinicio a las 00:00 UTC':'Pulsa un tiempo para correr contra su fantasma.'));
   if(!rows.length)message('Sin registros en este filtro. Sé el primero en marcar un tiempo.');
   if(rows[0]?.total>50)$('boardInfo').textContent+=' Se muestran los 50 primeros y tu posición.';
   if(mine){
    const gap=league?mine.prev-mine.points:mine.ms-mine.prev;
    $('myPosition').textContent='Tu puesto · '+mine.pos+' de '+mine.total+(mine.prev&&gap>0?' · A '+(league?gap+' puntos':(gap/1000).toFixed(3)+' s')+' del anterior':'')
   }
   for(const r of visible(rows)){
    const row=document.createElement(league?'div':'button');row.className='pilotRow'+(r.id===profile?.id?' mine':'');
    const driver=document.createElement('span'),sub=document.createElement('small'),score=document.createElement('b');
    driver.textContent=r.alias+' · '+r.country;sub.textContent=league?r.stages+'/'+LEAGUE_N+' tramos':cars.find(c=>c.id===r.car).name+' · '+r.id;
    score.textContent=league?r.points+' pts':time(r.ms);driver.append(sub);
    row.append('#'+r.pos,driver,score);appendPilot(list,row,r);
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
   const missing=visible((opts.friends||[]).map(id=>({id}))).map(r=>r.id).filter(id=>!rows.some(r=>r.id===id));
   if(missing.length){
    const {pilots}=await api('friends',{ids:missing});
    if(seq!==pending)return;
    for(const id of missing){
     const pilot=pilots.find(p=>p.id===id),row=document.createElement('div');
     row.className='pilotRow';
     row.append('–',pilot?pilot.alias+' · '+pilot.country:id,league?'Sin puntos':'Sin marca');
     appendPilot(list,row,pilot||{id,alias:id})
    }
   }
  }catch(e){if(seq===pending)message(e.message)}
 }
 for(const id of ['stageFilter','modeFilter','carFilter','countryFilter'])$(id).onchange=refresh;
 $('pilotSummary').onclick=()=>profile?settings():openDialog(refresh);
 $('myCountry').onclick=()=>{$('countryFilter').value=profile.country;refresh()};
 // las clasificaciones se refrescan solas mientras la pantalla está abierta
 const live=()=>!$('boards').classList.contains('hide')&&!$('menu').classList.contains('hide')&&!document.hidden;
 setInterval(()=>{if(live()&&!$('boardInfo').textContent.startsWith('Cargando fantasma'))refresh()},60000);
 addEventListener('online',()=>{if(live())refresh()});
 document.addEventListener('visibilitychange',()=>{if(live())refresh()});
 // panel del inicio: los 8 primeros de todos sus tramos en una sola petición, guardada 5 minutos
 // (un fallo, 1 minuto). Los tramos van ordenados: cambiar de tramo elegido no cambia la clave.
 const topsGet=createBoards.memo((ids,mode)=>api('tops',{stages:ids,mode,key:profile?.key}).then(r=>r.tops),300000,60000);
 function tops(stageIds,mode){
  const ids=[...new Set(stageIds)].sort();
  return topsGet(createBoards.topsKey(ids,mode),ids,mode)
 }
 function show(origin,friends=false,stage){
  friendStatus('');$('friendCode').value='';$('friendLink').hidden=true;
  from=origin;drawProfile();open();
  const c=current();$('stageFilter').value=stage||c.stage;$('modeFilter').value=c.mode;
  $('carFilter').value='';$('countryFilter').value=friends?'friends':'';refresh()
 }
 $('friendsOpen').onclick=()=>show('home',true);
 $('boardsOpen').onclick=()=>show('home');
 $('boardsBack').onclick=()=>{pending++;back(from)};
 function start(){
  currentRun=null;
  if(!profile?.active)return;
  const opts={...current(),key:profile.key};
  currentRun={opts,ready:sync().then(ok=>ok?api('start',opts):null).catch(()=>null)}
 }
 async function finish(ms,sp,trace){
  const run=currentRun;currentRun=null;
  const el=document.createElement('div');el.className='sectorGoal';
  const link=document.createElement('button');link.className='mini';link.textContent='Clasificaciones';link.onclick=()=>show('res');
  const note=document.createElement('p');el.append(note,link);$('res').append(el);
  if(!run){note.textContent='Tiempo local · Puedes competir en próximas carreras desde Clasificaciones.';return}
  note.textContent='Validando tiempo…';
  try{
   const ready=await run.ready;if(!ready)throw Error(createBoards.raceNote(syncError));
   const {world,national,vehicle}=await api('finish',{...run.opts,ticket:ready.ticket,ms,sp,trace});
   topsGet.clear();
   note.textContent=run.opts.mode+' · '+(world.ms<ms?'Tu récord · ':'')+'Mundial #'+world.pos+' · '+profile.country+' #'+national.pos+' · Coche #'+vehicle.pos+
    (world.prev&&world.ms>world.prev?' · A '+((world.ms-world.prev)/1000).toFixed(3)+' s del anterior':'')
  }catch(e){note.textContent=e.message}
 }
 return {askPilot,start,finish,invitation,tops,visible,show,me:()=>profile?.id}
}
// Quita las filas de pilotos bloqueados; las posiciones siguen siendo las reales
createBoards.hide=(rows,blocked)=>rows.filter(r=>!blocked.includes(r.id));
// Guarda cada promesa okMs si sale bien y failMs si falla, para no repetir una petición rota en cada giro del panel
createBoards.memo=(load,okMs,failMs,now=()=>Date.now())=>{
 const cache=new Map();
 const get=(key,...args)=>{
  const hit=cache.get(key),t=now();
  if(hit&&t-hit.at<(hit.failed?failMs:okMs))return hit.value;
  if(cache.size>5)cache.clear();
  const entry={at:t,failed:false,value:load(...args)};
  entry.value.catch(()=>{entry.failed=true;entry.at=now()});
  cache.set(key,entry);return entry.value
 };
 get.clear=()=>cache.clear();
 return get
};
createBoards.topsKey=(ids,mode)=>mode+'|'+[...ids].sort().join(',');
// Nota de la salida cuando el perfil no está listo. Solo se pide cambiar el apodo si el problema es el apodo:
// a un perfil vetado el servidor ya le dice que sus tiempos quedan en el dispositivo.
createBoards.raceNote=err=>!err?'Sin conexión en la salida. Tiempo solo local.':/bloqueado/.test(err)?err:err+' Cámbialo en Ajustes › Piloto.';
