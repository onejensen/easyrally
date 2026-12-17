// Direcciones que Electron abre en el navegador del sistema: las del juego y wa.me, solo por https
const HOSTS=['easyrally.sozolabs.es','easyrally.juanjensenz750.workers.dev','wa.me'];
function isExternalAllowed(url){
 try{const u=new URL(url);return u.protocol==='https:'&&HOSTS.includes(u.hostname)}catch{return false}
}
module.exports={isExternalAllowed,HOSTS};
