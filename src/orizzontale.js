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

/* niente zoom sul telefono: pizzico, doppio tocco e gesti di Safari bloccati */
if(touch){
  const no=e=>e.preventDefault();
  for(const ev of['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,no,{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault()},{passive:false});
  let ultimo=0;
  document.addEventListener('touchend',e=>{const ora=Date.now(),t=e.target;
    if(ora-ultimo<350&&!(t.closest&&t.closest('input,textarea,select')))e.preventDefault();ultimo=ora},{passive:false});
  document.addEventListener('dblclick',no,{passive:false});
}
