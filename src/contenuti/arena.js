/* Il Colosseo: ovale di sabbia chiuso da un muro, colonne per ripararsi e trappole a tempo.
   Niente strada e niente giri. Le trappole dipendono solo dal tempo di gara, quindi online non viaggia niente in rete. */
import {shade} from './auto.js';

/* secondi di partita */
export const DURATA=180;
const W=2800,H=2000,CX=W/2,CY=H/2,A=1150,B=800;
/* mezza auto: quanto resta lontano il suo centro da muro e colonne */
const CORPO=24;
const quattro=(x,y,r)=>[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[CX+a*x,CY+b*y,r]);
/* colonne: [x, y, raggio]. La prima è il piedistallo al centro */
export const COLONNE=[[CX,CY,80],...quattro(330,250,46),...quattro(720,330,42),...quattro(200,530,42),[CX-700,CY,60],[CX+700,CY,60]];
/* trappole. lame: segmento lungo 2·l nella direzione a · fuoco: cerchio di raggio r · fase: ritardo nel ciclo */
export const TRAPPOLE=[
  {t:'lame',x:CX,y:CY-300,a:0,l:95,r:26,fase:0},{t:'lame',x:CX,y:CY+300,a:0,l:95,r:26,fase:0},
  {t:'lame',x:CX-500,y:CY,a:Math.PI/2,l:95,r:26,fase:5},{t:'lame',x:CX+500,y:CY,a:Math.PI/2,l:95,r:26,fase:5},
  {t:'fuoco',x:CX-560,y:CY-440,r:85,fase:2},{t:'fuoco',x:CX+560,y:CY+440,r:85,fase:2},
  {t:'fuoco',x:CX+560,y:CY-440,r:85,fase:7},{t:'fuoco',x:CX-560,y:CY+440,r:85,fase:7},
];
/* ciclo [secondi totali, avviso, attiva], secondi di tregua all'inizio, danno: un colpo di lama, fuoco al secondo */
export const CICLO=[10,1.3,2.4],TREGUA=6,DANNO={lame:32,fuoco:42};
/* Armi nell'arena, rispetto alla gara (1 = uguale). dmg: danno · cd: ricarica · r: raggio o larghezza · heat: calore a colpo.
   In campo aperto chi spara dritto è molto avvantaggiato e chi piazza o lancia fatica: qui si pareggia. Le gare non cambiano. */
export const ARMI_ARENA={
  leggera:{dmg:0.76,cd:1,r:1,heat:1},
  pesante:{dmg:0.62,cd:1,r:1,heat:1.15},
  pompa:{dmg:1.35,cd:1,r:1,heat:1},
  mine:{dmg:1.6,cd:0.6,r:1.4,heat:1},
  chiodi:{dmg:4,cd:0.4,r:1.8,heat:1},
  molotov:{dmg:2.6,cd:0.55,r:1.85,heat:1},
  granate:{dmg:1.5,cd:0.65,r:1.4,heat:1},
  razzi:{dmg:0.9,cd:1.2,r:1,heat:1},
};
/* 0 = spenta, 1 = sta per scattare, 2 = attiva */
export function statoTrappola(tr,t){
  const k=t-TREGUA-tr.fase;if(k<0)return 0;const u=k%CICLO[0];return u<CICLO[1]?1:u<CICLO[1]+CICLO[2]?2:0;
}
/* distanza dal bordo della trappola (negativa = dentro) */
export function distTrappola(tr,x,y){
  let dx=x-tr.x,dy=y-tr.y;if(tr.t==='lame'){const c=Math.cos(tr.a),s=Math.sin(tr.a),k=Math.max(-tr.l,Math.min(tr.l,dx*c+dy*s));dx-=k*c;dy-=k*s}
  return Math.hypot(dx,dy)-tr.r;
}

/* ---------- muri ---------- */
/* quanto si è oltre il muro (negativo = dentro): buona approssimazione vicino al bordo, che è dove serve */
function muro(x,y){const dx=x-CX,dy=y-CY,f=Math.hypot(dx/A,dy/B);if(f<.4)return-B*.6;return f*(f-1)/Math.hypot(dx/A/A,dy/B/B)}
/* quanto si è dentro un ostacolo qualsiasi (negativo = libero) */
export function oltreArena(x,y){let m=muro(x,y);for(const[a,b,r]of COLONNE)m=Math.max(m,r-Math.hypot(x-a,y-b));return m}
/* rimette dentro un punto di raggio r e restituisce le direzioni verso gli ostacoli toccati */
export function contatti(o,r=CORPO){
  const out=[],m=muro(o.x,o.y)+r;
  if(m>0){const gx=(o.x-CX)/A/A,gy=(o.y-CY)/B/B,g=Math.hypot(gx,gy)||1,nx=gx/g,ny=gy/g;o.x-=nx*m;o.y-=ny*m;out.push([nx,ny])}
  for(const[a,b,R]of COLONNE){const dx=a-o.x,dy=b-o.y,d=Math.hypot(dx,dy)||1;if(d<R+r){const nx=dx/d,ny=dy/d;o.x=a-nx*(R+r);o.y=b-ny*(R+r);out.push([nx,ny])}}
  return out;
}
/* due punti si vedono se nessuna colonna sta in mezzo */
export function vista(p,q){
  const dx=q.x-p.x,dy=q.y-p.y,L=dx*dx+dy*dy||1;
  return COLONNE.every(([a,b,r])=>{const t=Math.max(0,Math.min(1,((a-p.x)*dx+(b-p.y)*dy)/L));return Math.hypot(p.x+dx*t-a,p.y+dy*t-b)>r});
}
/* cancelli: punti di partenza e di rinascita, col verso di chi entra */
export const CANCELLI=Array.from({length:10},(_,i)=>{const t=(18+36*i)*Math.PI/180,x=CX+A*.88*Math.cos(t),y=CY+B*.88*Math.sin(t);return{x,y,t,a:Math.atan2(CY-y,CX-x)}});
/* in partenza si riempiono alternando i lati */
export const ORDINE=[0,5,2,7,4,9,1,6,3,8];

/* ---------- la stessa forma di una pista, così grafica e minimappa la usano uguale ---------- */
export const ARENA={id:'colosseo',breve:'COLOSSEO',nome:'Colosseo',tipo:'Arena',rw:90,grip:1,seme:58};
const TEMA={luce:['#fff0d8','#ffe2c0','#f0c8b0'],menu:['#ffe2b4','#ffcf9c','#f0ae88'],lampi:[0xffa040,0xff7a30],lampA:.6,fari:.2};
let geo=null;
export function geoArena(){
  if(geo)return geo;const N=200,pts=[],ang=[];
  for(let i=0;i<N;i++){const t=i/N*Math.PI*2;pts.push([CX+A*Math.cos(t),CY+B*Math.sin(t)]);ang.push(Math.atan2(B*Math.cos(t),-A*Math.sin(t)))}
  return geo={id:ARENA.id,D:ARENA,arena:true,tema:TEMA,RW:90,WALL:90,pts,ang,N,W,H,sc:[]};
}
export function miniArena(x,s,ox,oy,col,lw){
  x.lineWidth=lw;x.strokeStyle=col;x.fillStyle='rgba(224,184,120,.28)';x.beginPath();x.ellipse(ox+CX*s,oy+CY*s,A*s,B*s,0,0,7);x.fill();x.stroke();
  x.fillStyle=col;for(const[a,b,r]of COLONNE){x.beginPath();x.arc(ox+a*s,oy+b*s,Math.max(1.5,r*s),0,7);x.fill()}
}

/* ---------- disegno ---------- */
export function disegnaArena(){
  let rs=ARENA.seme;const rnd=()=>{rs|=0;rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w|0,h|0)};
  const ov=(k,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(CX,CY,A+k,B+k,0,0,7);c.fill()};
  const cerchio=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  // fuori: selciato della città
  R(0,0,W,H,'#6f5a4c');for(let y=0;y<H;y+=24)for(let x=(y/24%2)*16;x<W;x+=32)R(x,y,30,22,rnd()<.5?'#7a6454':'#75604f');
  // spalti a gradoni, col pubblico
  ov(212,'#3f2d28');ov(200,'#b39a7c');
  const GENTE=['#d62828','#f2efe8','#ffd23f','#2f7fb8','#4a9a6a','#9a5aa8','#e08a3a'],PELLE=['#f0c8a0','#c98f64','#8a5a3c'];
  for(let g=5;g>=1;g--){ov(30+g*32,g%2?'#c9b08e':'#bba27f');ov(30+g*32-5,g%2?'#ad9472':'#a08764');
    const a=A+30+g*32-18,b=B+30+g*32-18,n=Math.round((a+b)*Math.PI/19);
    for(let i=0;i<n;i++){if(rnd()<.17)continue;const t=i/n*Math.PI*2,x=CX+Math.cos(t)*a+rnd()*4,y=CY+Math.sin(t)*b+rnd()*4;R(x-5,y-2,11,9,GENTE[(rnd()*GENTE.length)|0]);R(x-3,y-7,7,7,PELLE[(rnd()*3)|0]);R(x-3,y-8,7,3,'#3a2a22')}}
  // muro e sabbia
  ov(30,'#5d4436');ov(24,'#8f7258');ov(10,'#6b5040');ov(0,'#b98d56');ov(-14,'#d9b077');
  c.save();c.beginPath();c.ellipse(CX,CY,A-2,B-2,0,0,7);c.clip();
  for(let i=0;i<42000;i++)R(CX+(rnd()*2-1)*A,CY+(rnd()*2-1)*B,3,2,['#e3bd86','#cda268','#d3a96f','#e8c693'][(rnd()*4)|0]);
  for(let i=0;i<60;i++){c.strokeStyle='rgba(150,106,60,.22)';c.lineWidth=5;c.beginPath();c.arc(CX+(rnd()*2-1)*A,CY+(rnd()*2-1)*B,60+rnd()*160,rnd()*7,rnd()*7);c.stroke()}
  for(let i=0;i<16;i++){const x=CX+(rnd()*2-1)*A*.8,y=CY+(rnd()*2-1)*B*.8;for(let k=0;k<6;k++)cerchio(x+(rnd()-.5)*50,y+(rnd()-.5)*36,4+rnd()*13,'rgba(110,34,24,.22)')}
  c.lineWidth=10;c.strokeStyle='rgba(170,122,70,.55)';for(const k of[.27,.62]){c.beginPath();c.ellipse(CX,CY,A*k,B*k,0,0,7);c.stroke()}
  c.restore();
  // cancelli
  for(const g of CANCELLI){const x=CX+(A+8)*Math.cos(g.t),y=CY+(B+8)*Math.sin(g.t);c.save();c.translate(x,y);c.rotate(g.a);R(-26,-52,44,104,'#4a352b');R(-20,-44,34,88,'#1d1518');for(let k=-38;k<42;k+=13)R(-16,k,28,4,'#7d8590');R(14,-52,8,14,'#d62828');R(14,38,8,14,'#d62828');c.restore()}
  // fosse e feritoie delle trappole
  for(const t of TRAPPOLE){c.save();c.translate(t.x,t.y);
    if(t.t==='fuoco'){cerchio(0,0,t.r+7,'#5f5148');cerchio(0,0,t.r,'#2b2022');c.beginPath();c.arc(0,0,t.r,0,7);c.clip();for(let k=-t.r;k<t.r;k+=17){R(k,-t.r,5,t.r*2,'#6a6f78');R(-t.r,k,t.r*2,5,'#575c66')}}
    else{c.rotate(t.a);R(-t.l-30,-34,2*t.l+60,68,'#7a6a58');R(-t.l-24,-28,2*t.l+48,56,'#94836d');R(-t.l-16,-6,2*t.l+32,12,'#1d1518');for(let k=-t.l-20;k<t.l+20;k+=24){R(k,-26,12,7,'#c8323c');R(k+6,19,12,7,'#c8323c')}}
    c.restore()}
  // colonne spezzate e piedistallo
  COLONNE.forEach(([x,y,r],i)=>{cerchio(x+r*.3,y+r*.26,r*1.02,'rgba(60,30,20,.4)');cerchio(x,y,r,'#8f8374');cerchio(x,y,r-5,'#e2d8c6');
    for(let k=0;k<14;k++){const a=k/14*Math.PI*2;cerchio(x+Math.cos(a)*(r-6),y+Math.sin(a)*(r-6),r*.09,'#a89c8a')}
    cerchio(x,y,r*.74,'#cfc4b0');cerchio(x-r*.08,y-r*.08,r*.62,'#efe7d8');
    if(!i){cerchio(x,y,r*.5,'#8a5a20');cerchio(x-2,y-2,r*.44,'#ffd23f');cerchio(x,y,r*.27,'#8a5a20');cerchio(x-1,y-1,r*.21,'#fff0a0')}
    else for(let k=0;k<5;k++)R(x+(rnd()-.5)*r,y+(rnd()-.5)*r,r*.25,2,'#a89c8a')});
  // torce sul muro
  const lamps=[];for(let i=0;i<20;i++){const t=(i*18)*Math.PI/180,x=CX+(A+17)*Math.cos(t),y=CY+(B+17)*Math.sin(t);lamps.push([x,y]);cerchio(x,y,7,'#2b2022');cerchio(x,y,4,'#ffcf60')}
  return{cv,lamps};
}
