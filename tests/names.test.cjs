// Ningún texto del juego puede nombrar marcas, modelos o patrocinadores reales.
// Distingue mayúsculas (los nombres propios van con mayúscula; así no salta con :focus del CSS)
// y no cuenta números pegados a un punto (.555 es una coordenada)
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const BAN=['Toyota','Corolla','Celica','Yaris','Mitsubishi','Lancer','Lancia','Delta','Stratos','Subaru','Impreza','Ford','Focus','Fiesta','Escort','Hyundai','i20','Peugeot','Citroën','Citroen','Audi','Quattro','Martini','Marlboro','555','WRC','Castrol'];
const legal=path.join(__dirname,'..','legal');
const files=['index.html','routes.js','boards.js','progress.js','manifest.webmanifest'].map(f=>path.join(__dirname,'..',f)).filter(f=>fs.existsSync(f))
 .concat(fs.readdirSync(legal).filter(f=>f.endsWith('.html')).map(f=>path.join(legal,f)));
test('sin marcas ni modelos reales',()=>{
 const hits=[];
 for(const f of files){const txt=fs.readFileSync(f,'utf8');
  for(const w of BAN){const re=new RegExp('(^|[^\\p{L}\\p{N}_.])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[^\\p{L}\\p{N}_])','gu');let m;while((m=re.exec(txt)))hits.push(path.basename(f)+': '+w+' … '+txt.slice(Math.max(0,m.index-30),m.index+40).replace(/\s+/g,' '))}}
 assert.deepEqual(hits,[])
});
