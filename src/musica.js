/* Musica: menu e gara in loop continuo (Web Audio, con dissolvenza tra un giro e l'altro).
   Parte appena il browser lo permette: subito se può, altrimenti al primo tocco, clic o tasto. */
const BRANI={
  menu:{url:new URL('./audio/menu.mp3',import.meta.url).href,fine:162.5,xf:2.5,vol:.55},
  gara:{url:new URL('./audio/gara.mp3',import.meta.url).href,fine:154.7,xf:1.2,vol:.6},
};
const AC=window.AudioContext||window.webkitAudioContext;
let ctx=null,master=null,duck=null,cur=null,voglio='menu',pausa=false,muto=false;
const buf={},carica={};
try{muto=localStorage.getItem('ciotola_muto')==='1'}catch(e){}

function init(){
  if(ctx||!AC)return;
  ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);duck=ctx.createGain();duck.connect(master);volume(0);
  ctx.resume().catch(()=>{});
  prendi(voglio||'menu').then(()=>suona(voglio));
}
function prendi(n){
  if(!n||!ctx)return Promise.resolve();
  if(!carica[n])carica[n]=fetch(BRANI[n].url).then(r=>r.arrayBuffer()).then(a=>new Promise((ok,ko)=>ctx.decodeAudioData(a,ok,ko))).then(b=>{buf[n]=b}).catch(()=>{});
  return carica[n];
}
function volume(t=.4){if(!master)return;const v=muto?0:pausa?.3:1,now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setValueAtTime(master.gain.value,now);master.gain.linearRampToValueAtTime(v,now+t)}

/* un "giro" del brano: entra in dissolvenza, esce in dissolvenza e prepara il giro dopo */
function giro(p,t0,primo){
  const B=BRANI[p.n],b=buf[p.n],g=ctx.createGain(),s=ctx.createBufferSource();
  s.buffer=b;s.connect(g);g.connect(p.g);
  const fine=Math.min(B.fine,b.duration),inT=primo?.4:B.xf;
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(1,t0+inT);
  g.gain.setValueAtTime(1,t0+fine-B.xf);g.gain.linearRampToValueAtTime(0,t0+fine);
  s.start(t0);s.stop(t0+fine+.05);p.src.push(s);
  const prossimo=t0+fine-B.xf;
  p.timer=setTimeout(()=>{if(cur===p){p.src=p.src.slice(-2);giro(p,prossimo,false)}},Math.max(0,(prossimo-ctx.currentTime-3)*1000));
}
function suona(n){
  if(!ctx)return;
  if(cur&&cur.n===n)return;
  if(cur){const v=cur;clearTimeout(v.timer);const now=ctx.currentTime;v.g.gain.cancelScheduledValues(now);v.g.gain.setValueAtTime(v.g.gain.value,now);v.g.gain.linearRampToValueAtTime(0,now+.8);setTimeout(()=>v.src.forEach(s=>{try{s.stop()}catch(e){}}),900);cur=null}
  if(!n)return;
  if(!buf[n]){prendi(n).then(()=>{if(voglio===n&&!cur)suona(n)});return}
  const g=ctx.createGain();g.gain.value=BRANI[n].vol;g.connect(duck);
  cur={n,g,src:[],timer:0};giro(cur,ctx.currentTime+.05,true);
  volume(.6);
  if(n==='menu')prendi('gara');
}
function sblocca(){init();if(ctx&&ctx.state!=='running')ctx.resume().then(()=>suona(voglio)).catch(()=>{});else suona(voglio)}
for(const ev of['pointerdown','keydown','touchend'])addEventListener(ev,sblocca,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume()});

function aggiornaBottoni(){document.querySelectorAll('.btnMusica').forEach(b=>{b.textContent=muto?'♪ OFF':'♪ ON';b.setAttribute('aria-pressed',String(!muto));b.title=muto?'Accendi la musica':'Spegni la musica'})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.btnMusica');if(!b)return;Musica.muto(!muto)});

export const Musica={
  get spenta(){return muto},
  vai(n){voglio=n;pausa=false;if(ctx){suona(n);volume()}},
  pausa(v){pausa=!!v;volume()},
  /* abbassa solo la musica per un attimo, per far sentire un colpo grosso; k = quanto resta */
  abbassa(k=.45,t=.5){if(!duck)return;const n=ctx.currentTime,g=duck.gain;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(k,n+.03);g.linearRampToValueAtTime(1,n+.03+t)},
  /* per gli effetti sonori: stesso contesto e stessa uscita, così il tasto ♪ spegne anche loro */
  uscita(){return ctx&&master?{ctx,out:master}:null},
  muto(v){muto=!!v;try{localStorage.setItem('ciotola_muto',muto?'1':'0')}catch(e){}aggiornaBottoni();volume(.2)},
};
aggiornaBottoni();
init();
