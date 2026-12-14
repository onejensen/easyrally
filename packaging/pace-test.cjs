const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const {paceAdvice,brakeForce}=new Function(html.match(/const TS=[^;]+;/)[0]+html.match(/const VTGT=[^;]+;/)[0]+
 html.slice(html.indexOf('function brakeForce'),html.indexOf('function copilot('))+'return {paceAdvice,brakeForce}')();
function distances(kmh,grip=1,sev=2,crest=false){
 const n={i:400,sev,crest};
 let first=0,brake=0;
 for(let d=400;d>0;d--){
  const a=paceAdvice([n],400-d,1,kmh/3.6,brakeForce(true,grip),null);
  if(a&&!first)first=d;
  if(a?.brake&&!brake)brake=d
 }
 return {first,brake}
}
const speeds=[40,80,120,160],out=speeds.map(v=>distances(v));
console.log(out);
assert.equal(out[0].brake,0);
for(let i=1;i<out.length;i++){
 assert(out[i].first>out[i-1].first);
 assert(out[i].brake>out[i-1].brake);
 assert(out[i].first>out[i].brake)
}
assert(distances(160,.74).brake>distances(160,1.32).brake);
assert.equal(distances(160,1,3,true).brake,0);
assert.equal(distances(160,1,6).brake,0);
assert.equal(distances(56).brake,0);
assert.equal(paceAdvice([{i:20,sev:2}],0,1,15,15,null).brake,false);
