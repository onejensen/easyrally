// Con 3 tramos por país, el nombre del país solo no basta: hay que mostrar el número de tramo
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),boards=fs.readFileSync(__dirname+'/../boards.js','utf8');
test('reglas del campeonato al día',()=>assert.ok(!html.includes('Los 6 tramos de una temporada')));
test('resultado del campeonato, pausa, compartir, menú y clasificación usan el número de tramo',()=>{
 for(const bad of ['${STAGES[champ.list[i]].name}',"(STG.daily?'Tramo del día':STG.name)+' · '+CAR.name","'Tramo del día ('+DLBL+')':STG.name}","flag(STG)+' '+STG.name;","(st.daily?'Tramo del día':st.name)"])assert.ok(!html.includes(bad),bad);
 assert.match(boards,/option\('stageFilter',s\.daily\?[^;]*Tramo '\+s\.leg/)});
