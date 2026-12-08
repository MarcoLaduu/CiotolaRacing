// Sui telefoni il gioco è solo in orizzontale: al primo tocco prova a passare
// a schermo intero e bloccare l'orientamento (Android). Dove il browser non lo
// permette (iPhone) resta l'avviso "ruota il telefono" del CSS.
const touch=matchMedia('(pointer:coarse)').matches;
async function blocca(){
  try{
    if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:'hide'});
    if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');
  }catch(e){}
}
if(touch){
  addEventListener('pointerdown',blocca,{passive:true});
  document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement)blocca()});
}
