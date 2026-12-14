const fs=require('node:fs');
function chunk(tag,data){
 const header=Buffer.alloc(8);header.write(tag);header.writeUInt32BE(data.length+8,4);
 return Buffer.concat([header,data])
}
const icons=['128x128','256x256','512x512','512x512@2x'].map((name,i)=>chunk(['ic07','ic08','ic09','ic10'][i],fs.readFileSync('out/Rally.iconset/icon_'+name+'.png')));
fs.writeFileSync('out/Rally.icns',chunk('icns',Buffer.concat(icons)));
