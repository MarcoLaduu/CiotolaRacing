/* Piste: ogni tracciato è una lista di punti più un'ambientazione. Una sola è attiva alla volta (Pista.usa):
   pts, ang, N, RW e WALL cambiano con lei e chi li importa vede subito i valori nuovi.
   Il disegno del mondo pesa (una tela grande quanto la pista): si fa solo quando serve e si tiene solo quello attivo.
   Lato massimo della tela 4096 px, il limite delle texture su molti telefoni. */
import {shade} from './auto.js';
import {ARENA,geoArena,miniArena,disegnaArena,oltreArena} from './arena.js';

/* cp: punti di controllo · rw: mezza larghezza della strada · grip: tenuta (1 = asciutto) · giri: 3 se non indicato
   sc: scorciatoie sterrate. Primo e ultimo punto si agganciano alla strada più vicina, gli altri sono la traiettoria. */
export const PISTE=[
  {id:'tramonto',breve:'CITTÀ',nome:'Città al tramonto',tipo:'Equilibrata',desc:'Curve per tutti i gusti tra palazzi e palme.',rw:74,grip:1,seme:7,
    cp:[[400,400],[1300,330],[2000,420],[2700,330],[3300,520],[3450,1000],[3150,1350],[3450,1750],[3350,2350],[2850,2650],[2350,2400],[2250,1850],[2450,1300],[2050,950],[1500,1150],[1650,1650],[1450,2050],[1700,2500],[1250,2800],[700,2700],[350,2300],[550,1850],[300,1400],[500,1000],[300,700]]},
  {id:'porto',giri:4,breve:'PORTO',nome:'Porto di notte',tipo:'Veloce',desc:'Strada larga e curvoni: quasi sempre a tavoletta, in scia.',rw:86,grip:1,seme:21,
    cp:[[400,400],[1200,370],[2100,370],[2930,430],[3400,900],[3440,1700],[3250,2450],[2700,2850],[2000,2700],[1500,2250],[950,2300],[450,2050],[250,1500],[260,850]]},
  {id:'monte',breve:'MONTE',nome:'Monte sotto la pioggia',tipo:'Tecnica',desc:'Stretta e tortuosa. Asfalto bagnato: si scivola di più.',rw:66,grip:.88,seme:33,
    cp:[[400,400],[1100,360],[1650,520],[2150,350],[2650,500],[3150,440],[3400,850],[3080,1200],[2600,1010],[2150,1130],[1700,980],[1420,1330],[1780,1640],[2250,1490],[2680,1690],[3150,1610],[3400,2080],[3050,2480],[2450,2230],[1850,2180],[1600,2600],[1150,2880],[650,2680],[560,2180],[920,1780],[800,1330],[400,1130],[250,750]]},
  {id:'canyon',breve:'CANYON',nome:'Canyon',tipo:'Scorciatoie',desc:'Due sterrati tagliano le anse: più corti, ma lenti e stretti.',rw:74,grip:1,seme:45,
    cp:[[400,400],[1150,360],[1700,510],[1880,850],[2250,1010],[2640,850],[2790,510],[3250,400],[3500,850],[3430,1500],[3230,2050],[3420,2430],[2990,2700],[2470,2520],[2240,2120],[1700,1950],[1330,2350],[1300,2850],[800,3000],[400,2650],[320,2050],[560,1550],[300,950]],
    sc:[[[1640,480],[2000,640],[2380,500],[2830,480]],[[3210,1990],[2960,2180],[2790,1880],[2570,1830],[2500,2150],[2240,2100]]]},
];
/* l'arena non è una pista da scegliere: ci si arriva dalla modalità ARENA */
export const pistaDi=id=>id===ARENA.id?ARENA:PISTE.find(p=>p.id===id)||PISTE[0];
export const giriDi=id=>pistaDi(id).giri||3;
const KEY='ciotola_pista';
export function pistaSalvata(){try{return pistaDi(localStorage.getItem(KEY)).id}catch(e){return PISTE[0].id}}
export function salvaPista(id){try{localStorage.setItem(KEY,pistaDi(id).id)}catch(e){}}

/* luce: moltiplicata sull'immagine (alto, metà, basso) · lampi: colori dei lampioni · fari: intensità dei fari */
const TEMI={
  tramonto:{luce:['#ffe0c4','#fbd2cc','#e2c8ee'],menu:['#ffc6a8','#f2b4b8','#c9a6d8'],lampi:[0xffa860],lampA:.55,fari:.5,
    strada:'#45414c',grana:['#4c4853','#3e3a45','#4b4752','#3f3b46'],bordo:'#d8d2c4',mezzeria:'#e8d9a8',cordolo:['#ece6da','#c8323c'],banchina:['#a9988a','#b8a796','#9c8b7e']},
  porto:{luce:['#8f9be0','#8088cc','#7a78b8'],menu:['#8f9be0','#8088cc','#7a78b8'],lampi:[0x7fd4ff,0xff6ad5,0xffc070],lampA:.75,fari:.85,
    strada:'#3b3c48',grana:['#444552','#343540','#424350','#363743'],bordo:'#c9d6e6',mezzeria:'#ffd23f',cordolo:['#f0d060','#24242c'],banchina:['#6d7382','#7c8291','#5f6573']},
  monte:{luce:['#c3d0dc','#b8c4d2','#a9b4c8'],menu:['#c3d0dc','#b8c4d2','#a9b4c8'],lampi:[0xffd9a0],lampA:.45,fari:.7,pioggia:true,
    strada:'#41444c',grana:['#4b4f58','#383b43','#494d56','#3a3d45'],bordo:'#d5dade',mezzeria:'#dfe4e8',cordolo:['#e6e8ea','#b8343c'],banchina:['#6b6656','#7a7463','#5c5849']},
  canyon:{luce:['#fff4dc','#ffeccc','#ffdcb8'],menu:['#ffe2b4','#ffcf9c','#f0ae88'],lampi:[],lampA:0,fari:.15,
    strada:'#5b5052',grana:['#665a5b','#514648','#64585a','#534849'],bordo:'#eaddc8',mezzeria:'#f0dca0',cordolo:['#f2e8d8','#d9662c'],banchina:['#a8683e','#b87848','#955a34']},
};

/* ---------- geometria ---------- */
const PAD=420,STEP=20,START=40,SRW=44,SWALL=62;
/* curva morbida (Catmull-Rom) campionata a k punti a distanza costante */
const cr=(p0,p1,p2,p3,t)=>{const t2=t*t,t3=t2*t;return[0,1].map(j=>.5*(2*p1[j]+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3))};
function campiona(curva,chiusa,k){
  const m=curva.length,nd=chiusa?m:m-1,d=[];for(let i=0;i<nd;i++){const q=curva[(i+1)%m];d.push(Math.hypot(q[0]-curva[i][0],q[1]-curva[i][1]))}
  const L=d.reduce((a,b)=>a+b,0),out=[];if(!k)k=Math.round(L/STEP);const div=chiusa?k:k-1;
  let i=0,pos=0;for(let j=0;j<k;j++){const tg=j*L/div;while(i<nd-1&&pos+d[i]<tg){pos+=d[i];i++}const t=d[i]?Math.min(1,(tg-pos)/d[i]):0,a=curva[i],b=curva[(i+1)%m];out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
  return out;
}
const angoli=(ps,chiusa)=>ps.map((p,i)=>{const u=!chiusa&&i===ps.length-1,a=u?ps[i-1]:p,q=u?p:ps[(i+1)%ps.length];return Math.atan2(q[1]-a[1],q[0]-a[0])});
const geo={};
export function geometria(id){
  if(id===ARENA.id)return geoArena();
  const D=pistaDi(id);if(geo[D.id])return geo[D.id];
  const CP=D.cp,n=CP.length,SUB=40,curva=[];
  for(let i=0;i<n;i++)for(let k=0;k<SUB;k++)curva.push(cr(CP[(i-1+n)%n],CP[i],CP[(i+1)%n],CP[(i+2)%n],k/SUB));
  const raw=campiona(curva,true);
  let mx=Infinity,my=Infinity,Mx=-Infinity,My=-Infinity;
  raw.forEach(([x,y])=>{mx=Math.min(mx,x);my=Math.min(my,y);Mx=Math.max(Mx,x);My=Math.max(My,y)});
  const pts=raw.map(([x,y])=>[x-mx+PAD,y-my+PAD]);pts.push(...pts.splice(0,START));
  const G={id:D.id,D,tema:TEMI[D.id],RW:D.rw,WALL:D.rw+56,pts,ang:angoli(pts,true),N:pts.length,W:Math.ceil(Mx-mx+PAD*2),H:Math.ceil(My-my+PAD*2),sc:[]};
  /* scorciatoie: tanti punti quanti ne salta la strada, così il punto k della scorciatoia vale il punto a+k del giro */
  for(const s of D.sc||[]){
    const q=s.map(([x,y])=>[x-mx+PAD,y-my+PAD]),vicino=p=>{let b=1e9,bi=0;pts.forEach((r,i)=>{const d=Math.hypot(r[0]-p[0],r[1]-p[1]);if(d<b){b=d;bi=i}});return bi};
    const a=vicino(q[0]),b=vicino(q[q.length-1]);q[0]=pts[a];q[q.length-1]=pts[b];
    const c=[],m=q.length;for(let i=0;i<m-1;i++)for(let k=0;k<SUB;k++)c.push(cr(q[Math.max(0,i-1)],q[i],q[i+1],q[Math.min(m-1,i+2)],k/SUB));c.push(q[m-1]);
    const p=campiona(c,false,b-a+1);G.sc.push({a,b,pts:p,ang:angoli(p,false)});
  }
  return geo[D.id]=G;
}

/* ---------- pista attiva ---------- */
export let pts,ang,N,RW,WALL;
let G=null,tela=null;
function seg(a,b,x,y){const dx=b[0]-a[0],dy=b[1]-a[1];let t=((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const px=a[0]+dx*t,py=a[1]+dy*t;return{d2:(x-px)**2+(y-py)**2,px,py,t}}
const segNear=(x,y,i)=>seg(pts[i],pts[(i+1)%N],x,y);
function suSc(s,x,y){let best=null,k=0;for(let i=0;i<s.pts.length-1;i++){const r=seg(s.pts[i],s.pts[i+1],x,y);if(!best||r.d2<best.d2){best=r;k=i}}return{k,d:Math.sqrt(best.d2),px:best.px,py:best.py,t:best.t}}
/* punto della pista più vicino, cercato intorno all'ultimo noto (h). off = fuori strada, wall = distanza del muro,
   sterro = ruote sullo sterrato, sc = scorciatoia su cui ci si trova (-1 = strada). Tra strada e scorciatoia vince quella col muro più lontano. */
function nearest(x,y,h){
  if(G.arena)return{i:0,d:0,px:x,py:y,t:0,off:false,wall:1e9,sc:-1,sterro:false}; /* muri e colonne li gestisce arena.js */
  let best=null,bi=h;for(let k=-14;k<=14;k++){const i=((h+k)%N+N)%N,s=segNear(x,y,i);if(!best||s.d2<best.d2){best=s;bi=i}}
  const d=Math.sqrt(best.d2);let r={i:bi,d,px:best.px,py:best.py,t:best.t,off:d>RW-2,wall:WALL,sc:-1},off=r.off,terra=false;
  for(let j=0;j<G.sc.length;j++){const s=G.sc[j];if(h<s.a-24||h>s.b+24)continue;
    const q=suSc(s,x,y),o=q.d>SRW-2;off=off&&o;terra=terra||!o;
    if(q.d-SWALL<r.d-r.wall)r={i:s.a+q.k,d:q.d,px:q.px,py:q.py,t:q.t,wall:SWALL,sc:j}}
  r.sterro=terra&&d>RW-2;r.off=off;return r;
}
function nearestFull(x,y){let best=null,bi=0;for(let i=0;i<N;i++){const s=segNear(x,y,i);if(!best||s.d2<best.d2){best=s;bi=i}}return{i:bi,d:Math.sqrt(best.d2),px:best.px,py:best.py}}
/* quanto si è oltre il muro più vicino (negativo = dentro) */
function oltre(x,y){if(G.arena)return oltreArena(x,y);let m=nearestFull(x,y).d-WALL;for(const s of G.sc)m=Math.min(m,suSc(s,x,y).d-SWALL);return m}
function scalaMini(g,mw,mh){const s=Math.min(mw/g.W,mh/g.H)*.92;return{s,ox:(mw-g.W*s)/2,oy:(mh-g.H*s)/2}}
/* tracciato piccolo: minimappa e schede di scelta */
export function disegnaMini(g,x,mw,mh,col='rgba(255,255,255,.75)',lw=3){
  if(g.arena){const m=scalaMini(g,mw,mh);return miniArena(x,m.s,m.ox,m.oy,col,lw)}
  const{s,ox,oy}=scalaMini(g,mw,mh),via=(ps,chiudi)=>{x.beginPath();ps.forEach(([a,b],i)=>i?x.lineTo(ox+a*s,oy+b*s):x.moveTo(ox+a*s,oy+b*s));if(chiudi)x.closePath();x.stroke()};
  x.lineJoin='round';x.lineWidth=Math.max(1,lw*.6);x.strokeStyle='#ffb060';x.setLineDash([lw*.8,lw*.5]);g.sc.forEach(q=>via(q.pts));x.setLineDash([]);
  x.lineWidth=lw;x.strokeStyle=col;via(g.pts,true);
}

export const Pista={
  get id(){return G.id},get tema(){return G.tema},get W(){return G.W},get H(){return G.H},get sc(){return G.sc},get grip(){return G.D.grip},get geo(){return G},
  get pts(){return pts},get ang(){return ang},
  get canvas(){return(tela||(tela=disegna(G))).cv},get lamps(){return(tela||(tela=disegna(G))).lamps},
  usa(id){const g=geometria(id);if(g===G)return;
    /* libera la tela vecchia; se la gara la sta ancora usando ci pensa gara.js quando la sostituisce */
    if(tela&&!tela.cv.inUso)tela.cv.width=tela.cv.height=0;tela=null;
    G=g;({pts,ang,N,RW,WALL}=g)},
  nearest,nearestFull,oltre,
  /* punto e direzione all'indice i, seguendo la strada (via=-1) o la scorciatoia via */
  punto(i,via){const s=via>=0&&G.sc[via];return s&&i>=s.a&&i<=s.b?s.pts[i-s.a]:pts[i]},
  dir(i,via){const s=via>=0&&G.sc[via];return s&&i>=s.a&&i<=s.b?s.ang[i-s.a]:ang[i]},
  minimap:(m,mw,mh)=>scalaMini(G,mw,mh),
};
Pista.usa(pistaSalvata());

/* ---------- disegno del mondo ---------- */
function disegna(g){
if(g.arena)return disegnaArena();
const {pts,ang,N,W,H,RW,WALL,tema:M,id}=g;
let rs=g.D.seme;const rnd=()=>{rs|=0;rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w|0,h|0)};
const traccia=ps=>{const p=new Path2D();ps.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));return p};
const path=traccia(pts);path.closePath();const vie=g.sc.map(s=>traccia(s.pts));
c.lineJoin='round';c.lineCap='round';
const lamps=[],palms=[],blds=[],CELL=118;
const cerchio=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const macchie=(n,cols,s=2)=>{for(let i=0;i<n;i++)R(rnd()*W,rnd()*H,s,s,cols[(rnd()*cols.length)|0])};
/* celle libere: quanto dista il centro dal muro più vicino */
const celle=(f,marg=.62)=>{for(let gy=0;gy*CELL<H;gy++)for(let gx=0;gx*CELL<W;gx++){const x=gx*CELL,y=gy*CELL,d=oltreDi(g,x+CELL/2,y+CELL/2);if(d<CELL*marg)continue;f(x,y,d,gx,gy)}};

const SUOLO={
tramonto(){
  // selciato di base con piastrelle
  R(0,0,W,H,'#7c6a64');
  for(let y=0;y<H;y+=16)R(0,y,W,1,'#715f59');
  for(let y=0;y<H;y+=16)for(let x=((y/16)%2)*8;x<W;x+=16)R(x,y,1,16,'#715f59');
  for(let i=0;i<9000;i++)R(rnd()*W,rnd()*H,2,2,rnd()<.5?'#86736c':'#6c5b56');
  // isolati: edifici e parchi
  const roofs=['#c4704f','#d9a05b','#e8c9a0','#b5654a','#a48fb0','#d98c6a','#efd9b5','#9fb6a8','#c9a27e'];
  celle((x,y)=>{
    if(rnd()<.16){ // parco
      R(x+6,y+6,CELL-12,CELL-12,'#4f7a42');R(x+6,y+6,CELL-12,2,'#5f8f4e');
      for(let i=0;i<70;i++)R(x+8+rnd()*(CELL-18),y+8+rnd()*(CELL-18),2,2,rnd()<.5?'#5d8a4c':'#446b39');
      for(let k=0;k<3;k++)palms.push([x+20+rnd()*(CELL-40),y+20+rnd()*(CELL-40),1]);
      return;
    }
    const ins=()=>6+rnd()*12;const bx=x+ins(),by=y+ins(),bw=CELL-(bx-x)-ins(),bh=CELL-(by-y)-ins();
    blds.push({x:bx,y:by,w:bw,h:bh,z:12+rnd()*26,col:roofs[(rnd()*roofs.length)|0]});
  });
  palazzi();
},
porto(){
  R(0,0,W,H,'#565c6b');
  for(let y=0;y<H;y+=48)R(0,y,W,2,'#4c5260');for(let x=0;x<W;x+=48)R(x,0,2,H,'#4c5260');
  macchie(9000,['#5e6474','#4e5462','#525868']);
  const mare=[],roofs=['#7d8699','#6f7f92','#8a7f92','#5f7488','#94897c'];
  const cont=['#c8503c','#2f7fb8','#e0a030','#4a9a6a','#9a5aa8','#c9d1d9'];
  celle((x,y,d,gx,gy)=>{
    if(d>250){mare.push([x,y]);return}
    const k=rnd();
    if(k<.55){ // file di container
      const vert=rnd()<.5;for(let i=0;i<4;i++)for(let j=0;j<2;j++){if(rnd()<.15)continue;const a=8+i*26,b=8+j*52,w=22,h=46,[px,py,pw,ph]=vert?[x+a,y+b,w,h]:[x+b,y+a,h,w],col=cont[(rnd()*cont.length)|0];
        R(px+6,py+4,pw,ph,'rgba(8,8,20,.4)');R(px,py,pw,ph,col);R(px,py,pw,2,shade(col,.3));R(px,py,2,ph,shade(col,.3));R(px+pw-2,py,2,ph,shade(col,-.3));R(px,py+ph-2,pw,2,shade(col,-.3));
        for(let s=5;s<(vert?ph:pw)-4;s+=5)vert?R(px+3,py+s,pw-6,1,shade(col,-.18)):R(px+s,py+3,1,ph-6,shade(col,-.18))}
    }else if(k<.88){const m=()=>5+rnd()*8,bx=x+m(),by=y+m();blds.push({x:bx,y:by,w:CELL-(bx-x)-m(),h:CELL-(by-y)-m(),z:14+rnd()*16,col:roofs[(rnd()*roofs.length)|0]})}
    else{ // gru gialla
      R(x+30,y+20,60,80,'rgba(8,8,20,.35)');R(x+22,y+14,8,84,'#d9a520');R(x+82,y+14,8,84,'#d9a520');for(let s=0;s<4;s++)R(x+22,y+18+s*24,68,4,'#b8861a');R(x+6,y+50,104,12,'#ffd23f');R(x+6,y+50,104,2,'#fff0a0');R(x+62,y+44,20,24,'#c8503c')}
  });
  // acqua con banchine e riflessi
  mare.forEach(([x,y])=>R(x-6,y-6,CELL+12,CELL+12,'#8a8f9c'));mare.forEach(([x,y])=>R(x,y,CELL,CELL,'#1d3f63'));
  mare.forEach(([x,y])=>{for(let i=0;i<26;i++)R(x+rnd()*(CELL-16),y+rnd()*(CELL-4),6+rnd()*12,2,rnd()<.5?'#2a557f':'#17334f');for(let i=0;i<3;i++)R(x+rnd()*(CELL-10),y+rnd()*(CELL-4),8,2,'#5f9ac8')});
  palazzi();
},
monte(){
  R(0,0,W,H,'#4f6e48');macchie(30000,['#587a4f','#466440','#5f8255','#42603c'],3);
  const alberi=[];
  celle((x,y)=>{
    const k=rnd();
    if(k<.07){blds.push({x:x+22,y:y+26,w:72,h:62,z:16,col:'#8a5a3c',baita:1});return}
    if(k<.16){ // laghetto
      c.fillStyle='#3d5a38';c.beginPath();c.ellipse(x+58,y+60,52,40,rnd(),0,7);c.fill();c.fillStyle='#4a7088';c.beginPath();c.ellipse(x+58,y+58,46,34,rnd(),0,7);c.fill();for(let i=0;i<7;i++)R(x+30+rnd()*50,y+38+rnd()*38,8,2,'#7ea6ba');return}
    if(k<.26){for(let i=0;i<4;i++)roccia(x+20+rnd()*78,y+20+rnd()*78,9+rnd()*13,'#7d8084');return}
    const n=3+(rnd()*3|0);for(let i=0;i<n;i++)alberi.push([x+14+rnd()*90,y+14+rnd()*90,17+rnd()*13]);
  },.35);
  palazzi();alberi.sort((a,b)=>a[1]-b[1]).forEach(a=>abete(...a));
},
canyon(){
  R(0,0,W,H,'#c98d58');macchie(26000,['#d39a66','#bd8250','#d8a270','#b87a4a'],3);
  for(let i=0;i<700;i++){const x=rnd()*W,y=rnd()*H,l=20+rnd()*50;R(x,y,l,2,'#ba7f4e');R(x+8,y+4,l*.7,2,'#d6a06c')}
  celle((x,y,d)=>{
    const k=rnd();
    if(k<.5){ // mesa: strati di roccia, più alta lontano dalla strada
      const w=74+rnd()*30,h=74+rnd()*30,bx=x+(CELL-w)/2,by=y+(CELL-h)/2,z=d>200?4:3,cols=['#a85a34','#bb6a3e','#cc7c4a','#dc9260'];
      R(bx+20,by+16,w,h,'rgba(70,25,20,.35)');
      for(let s=0;s<z;s++){const m=s*9;R(bx+m,by+m+4,w-2*m,h-2*m-4,shade(cols[s],-.18));R(bx+m+4,by+m,w-2*m-8,h-2*m-2,cols[s]);R(bx+m+4,by+m,w-2*m-8,2,shade(cols[s],.22))}
      for(let i=0;i<9;i++)R(bx+30+rnd()*(w-62),by+30+rnd()*(h-62),4,2,'#c57a48');
    }else if(k<.7){for(let i=0;i<3;i++)roccia(x+20+rnd()*78,y+20+rnd()*78,8+rnd()*12,'#a8683e')}
    else for(let i=0;i<2;i++)palms.push([x+18+rnd()*82,y+18+rnd()*82]);
  });
}};
function roccia(x,y,r,col){cerchio(x+r*.35,y+r*.3,r,'rgba(20,14,24,.35)');cerchio(x,y,r,shade(col,-.22));cerchio(x-r*.12,y-r*.14,r*.82,col);cerchio(x-r*.3,y-r*.34,r*.36,shade(col,.22))}
function abete(x,y,r){cerchio(x+r*.45,y+r*.4,r*.95,'rgba(14,20,26,.38)');for(const[k,col]of[[1,'#1f4030'],[.74,'#2a5540'],[.48,'#376b4e'],[.22,'#4f8a62']]){c.fillStyle=col;c.beginPath();for(let i=0;i<16;i++){const a=i/16*Math.PI*2,q=r*k*(i%2?.72:1);c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.fill()}}
function palazzi(){
  // ombre lunghe del tramonto (sole da ovest)
  c.fillStyle='rgba(20,10,30,.38)';
  blds.forEach(b=>{const sx=b.z*1.1,sy=b.z*.45;c.beginPath();c.moveTo(b.x+b.w,b.y);c.lineTo(b.x+b.w+sx,b.y+sy);c.lineTo(b.x+b.w+sx,b.y+b.h+sy);c.lineTo(b.x+sx,b.y+b.h+sy);c.lineTo(b.x,b.y+b.h);c.lineTo(b.x+b.w,b.y+b.h);c.closePath();c.fill()});
  blds.forEach(b=>{
    const dk=shade(b.col,-.25),lt=shade(b.col,.25);
    R(b.x,b.y,b.w,b.h,b.col);R(b.x,b.y,b.w,3,lt);R(b.x,b.y,3,b.h,lt);R(b.x+b.w-3,b.y,3,b.h,dk);R(b.x,b.y+b.h-3,b.w,3,dk);
    if(b.baita){for(let i=7;i<b.h-4;i+=7)R(b.x+3,b.y+i,b.w-6,2,dk);R(b.x,b.y+b.h/2-2,b.w,4,lt);R(b.x+b.w-22,b.y+12,10,10,'#55555d');return}
    R(b.x+5,b.y+5,b.w-10,b.h-10,shade(b.col,-.06));
    const k=rnd();
    if(k<.3){for(let yy=b.y+10;yy<b.y+b.h-14;yy+=9)for(let xx=b.x+10;xx<b.x+b.w-16;xx+=13){R(xx,yy,11,7,'#2b4a7a');R(xx,yy,11,1,'#6f9bd6');R(xx+5,yy,1,7,'#1d3557')}}
    else if(k<.55){const tx=b.x+b.w/2-8,ty=b.y+b.h/2-8;c.fillStyle='#d8d8d8';c.beginPath();c.arc(tx+8,ty+8,9,0,7);c.fill();c.fillStyle='#a8a8a8';c.beginPath();c.arc(tx+9,ty+9,6,0,7);c.fill()}
    else if(k<.8){for(let i=0;i<6;i++)R(b.x+10+(i%3)*14,b.y+10+(i/3|0)*12,10,8,'#3a3a40')}
    else{R(b.x+8,b.y+8,b.w-16,b.h-16,'#8a6a4a');for(let i=0;i<10;i++){const px=b.x+12+rnd()*(b.w-28),py=b.y+12+rnd()*(b.h-28);R(px,py,7,7,'#3f7a35');R(px+2,py+2,3,3,'#5fa84e')}}
    for(let i=0;i<2;i++){const ax=b.x+8+rnd()*(b.w-24),ay=b.y+8+rnd()*(b.h-20);R(ax,ay,12,9,'#9aa1a8');R(ax+2,ay+2,8,5,'#5a6168');R(ax+12,ay+2,3,5,'rgba(0,0,0,.3)')}
  });
}
SUOLO[id]();

// marciapiede, cordoli e asfalto; gli sterrati si aprono nel cordolo ma restano sotto l'asfalto
const st=(w,col,dash,p=path)=>{c.setLineDash(dash||[]);c.lineWidth=w;c.strokeStyle=col;c.stroke(p)};
const [B1,B2,B3]=M.banchina;
st(2*WALL+20,B1);vie.forEach(v=>st(2*SWALL+20,B1,[],v));st(2*WALL+20-6,B2);vie.forEach(v=>st(2*SWALL+14,B2,[],v));
for(let i=0;i<N;i+=2){const p=pts[i],a=ang[i];for(const s of[-1,1]){const o=WALL+4;R(p[0]-Math.sin(a)*o*s,p[1]+Math.cos(a)*o*s,3,3,B3)}}
st(2*RW+14,M.cordolo[0]);st(2*RW+14,M.cordolo[1],[22,22]);
vie.forEach((v,j)=>{const s=g.sc[j],n=s.pts.length;st(2*SRW+8,'#7a4a2a',[],v);st(2*SRW,'#96613a',[],v);
  for(let i=0;i<n*22;i++){const k=(rnd()*n)|0,p=s.pts[k],a=s.ang[k],o=(rnd()*2-1)*(SRW-4);R(p[0]-Math.sin(a)*o,p[1]+Math.cos(a)*o,3,2,rnd()<.5?'#a87048':'#845430')}
  for(const o of[-14,14]){c.setLineDash([]);c.lineWidth=5;c.strokeStyle='rgba(80,48,28,.5)';c.beginPath();s.pts.forEach((p,k)=>c.lineTo(p[0]-Math.sin(s.ang[k])*o,p[1]+Math.cos(s.ang[k])*o));c.stroke()}});
const [g1,g2,g3,g4]=M.grana;
st(2*RW,M.strada);
for(let i=0;i<26000;i++){const k=(rnd()*N)|0,p=pts[k],a=ang[k],o=(rnd()*2-1)*(RW-6),along=rnd()*24;R(p[0]-Math.sin(a)*o+Math.cos(a)*along,p[1]+Math.cos(a)*o+Math.sin(a)*along,2,2,rnd()<.5?g1:g2)}
st(2*RW-10,M.bordo);st(2*RW-14,M.strada);
for(let i=0;i<9000;i++){const k=(rnd()*N)|0,p=pts[k],a=ang[k],o=(rnd()*2-1)*(RW-10);R(p[0]-Math.sin(a)*o,p[1]+Math.cos(a)*o,2,2,rnd()<.5?g3:g4)}
if(M.pioggia)for(let i=0;i<150;i++){const k=(rnd()*N)|0,p=pts[k],a=ang[k],o=(rnd()*2-1)*(RW-24),x=p[0]-Math.sin(a)*o,y=p[1]+Math.cos(a)*o,l=12+rnd()*22;
  c.fillStyle='rgba(120,150,176,.34)';c.beginPath();c.ellipse(x,y,l,l*.42,a,0,7);c.fill();c.fillStyle='rgba(205,225,240,.4)';c.beginPath();c.ellipse(x-l*.2,y-l*.1,l*.45,l*.1,a,0,7);c.fill()}
st(3,M.mezzeria,[26,22]);c.setLineDash([]);

// strisce pedonali e linea del traguardo
function croce(p,a,fn){c.save();c.translate(p[0],p[1]);c.rotate(a);fn();c.restore()}
const across=(i,fn)=>croce(pts[i],ang[i],fn);
if(id==='tramonto'||id==='porto')for(const fi of[.3,.62,.84])across((N*fi)|0,()=>{for(let k=-RW+12;k<RW-12;k+=14){c.fillStyle='#eee8da';c.fillRect(-14,k,28,8)}});
across(0,()=>{for(let k=-RW;k<RW;k+=8)for(let r=0;r<3;r++){c.fillStyle=((k/8+r)&1)?'#111':'#f4f4f4';c.fillRect(-12+r*8,k,8,8)}});
for(let s=0;s<6;s++){const i=(N-4-(s>>1)*5),o=(s%2?1:-1)*30;across(i,()=>{c.fillStyle='rgba(240,236,220,.7)';c.fillRect(-2,o-16,2,32);c.fillRect(-2,o-16,18,2);c.fillRect(-2,o+14,18,2)})}
// frecce all'imbocco degli sterrati
g.sc.forEach(s=>{let k=0;while(k<s.pts.length-1&&oltreStrada(g,s.pts[k])<4)k++;
  for(let j=0;j<3;j++){const q=Math.min(s.pts.length-1,k+j*3);croce(s.pts[q],s.ang[q],()=>{c.fillStyle='#ffd23f';c.beginPath();c.moveTo(-6,-20);c.lineTo(6,-20);c.lineTo(18,0);c.lineTo(6,20);c.lineTo(-6,20);c.lineTo(6,0);c.fill()})}});

// alberi e lampioni lungo la strada
const libero=(x,y,m)=>oltreStrada(g,[x,y])>m&&g.sc.every(s=>suSc(s,x,y).d>SRW+m);
for(let i=0;i<N;i+=9){const p=pts[i],a=ang[i],s=(i/9)%2?1:-1,o=RW+34;const x=p[0]-Math.sin(a)*o*s,y=p[1]+Math.cos(a)*o*s;if(libero(x,y,24))palms.push([x,y,0])}
if(M.lampi.length)for(let i=4;i<N;i+=13){const p=pts[i],a=ang[i],s=(i%2)?1:-1,o=RW+18;const x=p[0]-Math.sin(a)*o*s,y=p[1]+Math.cos(a)*o*s;if(libero(x,y,10)){lamps.push([x,y]);R(x-2,y-2,5,5,'#2b2b30');R(x-1,y-1,3,3,'#ffe6a0')}}
const PIANTA={
  tramonto([x,y]){
    c.fillStyle='rgba(20,10,30,.35)';c.beginPath();c.ellipse(x+16,y+7,16,9,.2,0,7);c.fill();
    const leaves=7;for(let k=0;k<leaves;k++){const a=k/leaves*Math.PI*2+rnd()*.3;for(let r=0;r<17;r+=2){R(x+Math.cos(a)*r-2,y+Math.sin(a)*r-2,4,4,r<10?'#3f7d36':'#2f6328')}R(x+Math.cos(a)*16-1,y+Math.sin(a)*16-1,3,3,'#5a9a46')}
    R(x-4,y-4,8,8,'#7a5a32');R(x-2,y-2,3,3,'#a07a48')},
  porto([x,y]){R(x-3,y-1,16,14,'rgba(8,8,20,.35)');cerchio(x,y,8,'#2b2b34');cerchio(x-1,y-1,6,'#c8503c');cerchio(x-2,y-2,2.5,'#ffb0a0')},
  monte([x,y]){abete(x,y,15+rnd()*5)},
  canyon([x,y]){R(x+3,y+4,22,10,'rgba(70,25,20,.32)');cerchio(x,y,10,'#3a6b3c');cerchio(x-1,y-1,7,'#4f8a4c');for(let k=0;k<8;k++){const a=k/8*6.283;R(x+Math.cos(a)*8-1,y+Math.sin(a)*8-1,2,2,'#d8e8b0')}R(x-2,y-2,4,4,rnd()<.4?'#ff7a9a':'#6fa860')},
};
palms.forEach(PIANTA[id]);
return{cv,lamps};
}
/* come nearestFull e oltre, ma su una pista qualsiasi (servono al disegno) */
function oltreStrada(g,[x,y]){let b=1e18;for(let i=0;i<g.N;i++){const r=seg(g.pts[i],g.pts[(i+1)%g.N],x,y);if(r.d2<b)b=r.d2}return Math.sqrt(b)-g.RW}
function oltreDi(g,x,y){let m=oltreStrada(g,[x,y])+g.RW-g.WALL;for(const s of g.sc)m=Math.min(m,suSc(s,x,y).d-SWALL);return m}
