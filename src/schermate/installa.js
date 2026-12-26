/* Pulsante INSTALLA: installa il gioco come app (Android/Chrome) o spiega come farlo su iPhone */
const btn=document.getElementById('installa'),ov=document.getElementById('installaOv');
const giaApp=()=>matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let invito=null;

if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('../sw.js').catch(()=>{});

function aggiorna(){btn.hidden=giaApp()||!(invito||ios)}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invito=e;aggiorna()});
addEventListener('appinstalled',()=>{invito=null;aggiorna()});
btn.addEventListener('click',async()=>{
  if(invito){invito.prompt();try{await invito.userChoice}catch(e){}invito=null;aggiorna();return}
  ov.hidden=false;
});
ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-chiudi]'))ov.hidden=true});
aggiorna();
