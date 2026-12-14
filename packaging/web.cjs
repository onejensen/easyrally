const fs=require('node:fs');
fs.mkdirSync('www',{recursive:true});
for(const f of ['index.html','routes.js','boards.js','vendor','icon-192.png','icon-512.png','manifest.webmanifest','og.jpg'])
 fs.cpSync('../'+f,'www/'+f,{recursive:true});
