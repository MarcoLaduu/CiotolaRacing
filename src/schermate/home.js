/* Sfondo comune dei menu (la pista scelta, in pixel art) e schermata iniziale con le auto che sfrecciano una alla volta */
import {car,CARS} from '../contenuti/auto.js';
import {Pista} from '../contenuti/pista.js';

const cv=document.getElementById('sfondo'),g=cv.getContext('2d');
const T=Pista,PX=2,RIF=14; // punto del rettilineo di partenza
let W=0,H=0,modo='titolo',t0=performance.now(),run=true;

/* sprite delle auto viste dall'alto (muso in su) */
const sprite=CARS.map(k=>{const c=document.createElement('canvas');c.width=48;c.height=84;const x=c.getContext('2d');x.translate(4,4);car(x,k.v,0);return c});
const ombra=sprite.map(s=>{const c=document.createElement('canvas');c.width=48;c.height=84;const x=c.getContext('2d');x.drawImage(s,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#000';x.fillRect(0,0,48,84);return c});

function resize(){W=Math.ceil(innerWidth/PX);H=Math.ceil(innerHeight/PX);cv.width=W;cv.height=H;g.imageSmoothingEnabled=false}
addEventListener('resize',resize);resize();

/* corsie e ordine di passaggio */
const corsie=[-30,30,-8,38,-36,14,-22,30,-4,24];
const PASSO=1.2,DURATA=2.6;

function frame(now){
  requestAnimationFrame(frame);
  if(!run||document.getElementById('play').hidden===false)return;
  const t=(now-t0)/1000,[px,py]=T.pts[RIF],a=T.ang[RIF];
  const pan=Math.sin(t/16*Math.PI*2)*20;
  g.save();
  g.fillStyle='#3a3944';g.fillRect(0,0,W,H);
  // la pista ruotata in orizzontale, centrata sul rettilineo
  g.translate(W/2-pan,H/2+(modo==='titolo'?12:0));g.rotate(-a);g.translate(-px,-py);
  g.drawImage(T.canvas,0,0);
  g.restore();
  // auto che passano una alla volta (solo sulla schermata iniziale)
  if(modo==='titolo'){
    const n=CARS.length,giro=n*PASSO;
    for(let i=0;i<n;i++){
      let u=((t-i*PASSO)%giro+giro)%giro;if(u>DURATA)continue;
      const k=u/DURATA,x=-80+(W+160)*k,y=H/2+12+corsie[i%corsie.length]*1,vib=Math.floor(t*14+i)%2;
      for(let s=1;s<=4;s++){g.globalAlpha=.08*(5-s);g.fillStyle='#fff0c8';g.fillRect(x-30-s*14,y-9,14,18)}
      g.globalAlpha=1;
      g.save();g.translate(x+4,y+3);g.rotate(Math.PI/2);g.globalAlpha=.35;g.drawImage(ombra[i],-24,-42);g.restore();
      g.save();g.translate(x,y+vib);g.rotate(Math.PI/2);g.drawImage(sprite[i],-24,-42);g.restore();
    }
  }
  // luce del tramonto e velo scuro per leggere i testi
  g.globalCompositeOperation='multiply';const gr=g.createLinearGradient(0,0,W,H);const L=T.tema.menu;gr.addColorStop(0,L[0]);gr.addColorStop(.6,L[1]);gr.addColorStop(1,L[2]);g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='source-over';
  if(modo==='titolo'){const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(22,19,31,.85)');v.addColorStop(.32,'rgba(22,19,31,.15)');v.addColorStop(.62,'rgba(22,19,31,0)');v.addColorStop(1,'rgba(22,19,31,.82)');g.fillStyle=v}
  else g.fillStyle='rgba(22,19,31,.84)';
  g.fillRect(0,0,W,H);
}
requestAnimationFrame(frame);
if(matchMedia('(prefers-reduced-motion: reduce)').matches)t0=performance.now()-10*PASSO*1000+.4*1000;

export const Sfondo={modo(m){modo=m}};
