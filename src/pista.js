/* Pista: tracciato, mondo disegnato in pixel art (città al tramonto) */
import {shade} from './auto.js';

export const Pista=(()=>{
const RW=74, WALL=RW+56, PAD=420;
const CP=[[400,400],[1300,330],[2000,420],[2700,330],[3300,520],[3450,1000],[3150,1350],[3450,1750],[3350,2350],[2850,2650],[2350,2400],[2250,1850],[2450,1300],[2050,950],[1500,1150],[1650,1650],[1450,2050],[1700,2500],[1250,2800],[700,2700],[350,2300],[550,1850],[300,1400],[500,1000],[300,700]];
let rs=7;const rnd=()=>{rs|=0;rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* curva morbida (Catmull-Rom), poi punti a distanza costante (STEP px) */
const curva=[];const n=CP.length,SUB=40,STEP=20;
for(let i=0;i<n;i++){const p0=CP[(i-1+n)%n],p1=CP[i],p2=CP[(i+1)%n],p3=CP[(i+2)%n];
  for(let k=0;k<SUB;k++){const t=k/SUB,t2=t*t,t3=t2*t;
    curva.push([0,1].map(j=>.5*(2*p1[j]+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)))}}
const raw=[];{const m=curva.length,d=curva.map((p,i)=>Math.hypot(curva[(i+1)%m][0]-p[0],curva[(i+1)%m][1]-p[1])),L=d.reduce((a,b)=>a+b,0),k=Math.round(L/STEP);
  let i=0,pos=0;for(let j=0;j<k;j++){const tg=j*L/k;while(pos+d[i]<tg){pos+=d[i];i=(i+1)%m}const t=d[i]?(tg-pos)/d[i]:0,a=curva[i],b=curva[(i+1)%m];raw.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
let mx=Infinity,my=Infinity,Mx=-Infinity,My=-Infinity;
raw.forEach(([x,y])=>{mx=Math.min(mx,x);my=Math.min(my,y);Mx=Math.max(Mx,x);My=Math.max(My,y)});
const START=40;const pts=raw.map(([x,y])=>[x-mx+PAD,y-my+PAD]);pts.push(...pts.splice(0,START));
const N=pts.length,W=Math.ceil(Mx-mx+PAD*2),H=Math.ceil(My-my+PAD*2);
const ang=pts.map((p,i)=>{const q=pts[(i+1)%N];return Math.atan2(q[1]-p[1],q[0]-p[0])});

function segNear(x,y,i){const a=pts[i],b=pts[(i+1)%N],dx=b[0]-a[0],dy=b[1]-a[1];let t=((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const px=a[0]+dx*t,py=a[1]+dy*t;return{d2:(x-px)**2+(y-py)**2,px,py,t}}
function nearest(x,y,h){let best=null,bi=h;for(let k=-14;k<=14;k++){const i=((h+k)%N+N)%N,s=segNear(x,y,i);if(!best||s.d2<best.d2){best=s;bi=i}}return{i:bi,d:Math.sqrt(best.d2),px:best.px,py:best.py,t:best.t}}
function nearestFull(x,y){let best=null,bi=0;for(let i=0;i<N;i++){const s=segNear(x,y,i);if(!best||s.d2<best.d2){best=s;bi=i}}return{i:bi,d:Math.sqrt(best.d2),px:best.px,py:best.py}}

/* ---------- disegno del mondo ---------- */
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x|0,y|0,w|0,h|0)};
const path=new Path2D();pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
c.lineJoin='round';c.lineCap='round';

// selciato di base con piastrelle
R(0,0,W,H,'#7c6a64');
for(let y=0;y<H;y+=16)R(0,y,W,1,'#715f59');
for(let y=0;y<H;y+=16)for(let x=((y/16)%2)*8;x<W;x+=16)R(x,y,1,16,'#715f59');
for(let i=0;i<9000;i++)R(rnd()*W,rnd()*H,2,2,rnd()<.5?'#86736c':'#6c5b56');

// isolati: edifici e parchi
const CELL=118,lamps=[],palms=[],blds=[];
const roofs=['#c4704f','#d9a05b','#e8c9a0','#b5654a','#a48fb0','#d98c6a','#efd9b5','#9fb6a8','#c9a27e'];
for(let gy=0;gy*CELL<H;gy++)for(let gx=0;gx*CELL<W;gx++){
  const x=gx*CELL,y=gy*CELL,cx=x+CELL/2,cy=y+CELL/2;
  const d=nearestFull(cx,cy).d;
  if(d<WALL+CELL*.62)continue;
  if(rnd()<.16){ // parco
    R(x+6,y+6,CELL-12,CELL-12,'#4f7a42');R(x+6,y+6,CELL-12,2,'#5f8f4e');
    for(let i=0;i<70;i++)R(x+8+rnd()*(CELL-18),y+8+rnd()*(CELL-18),2,2,rnd()<.5?'#5d8a4c':'#446b39');
    for(let k=0;k<3;k++)palms.push([x+20+rnd()*(CELL-40),y+20+rnd()*(CELL-40),1]);
    continue;
  }
  const ins=()=>6+rnd()*12;const bx=x+ins(),by=y+ins(),bw=CELL-(bx-x)-ins(),bh=CELL-(by-y)-ins();
  blds.push({x:bx,y:by,w:bw,h:bh,z:12+rnd()*26,col:roofs[(rnd()*roofs.length)|0]});
}
// ombre lunghe del tramonto (sole da ovest)
c.fillStyle='rgba(20,10,30,.38)';
blds.forEach(b=>{const sx=b.z*1.1,sy=b.z*.45;c.beginPath();c.moveTo(b.x+b.w,b.y);c.lineTo(b.x+b.w+sx,b.y+sy);c.lineTo(b.x+b.w+sx,b.y+b.h+sy);c.lineTo(b.x+sx,b.y+b.h+sy);c.lineTo(b.x,b.y+b.h);c.lineTo(b.x+b.w,b.y+b.h);c.closePath();c.fill()});
blds.forEach(b=>{
  const dk=shade(b.col,-.25),lt=shade(b.col,.25);
  R(b.x,b.y,b.w,b.h,b.col);R(b.x,b.y,b.w,3,lt);R(b.x,b.y,3,b.h,lt);R(b.x+b.w-3,b.y,3,b.h,dk);R(b.x,b.y+b.h-3,b.w,3,dk);
  R(b.x+5,b.y+5,b.w-10,b.h-10,shade(b.col,-.06));
  const k=rnd();
  if(k<.3){for(let yy=b.y+10;yy<b.y+b.h-14;yy+=9)for(let xx=b.x+10;xx<b.x+b.w-16;xx+=13){R(xx,yy,11,7,'#2b4a7a');R(xx,yy,11,1,'#6f9bd6');R(xx+5,yy,1,7,'#1d3557')}}
  else if(k<.55){const tx=b.x+b.w/2-8,ty=b.y+b.h/2-8;c.fillStyle='#d8d8d8';c.beginPath();c.arc(tx+8,ty+8,9,0,7);c.fill();c.fillStyle='#a8a8a8';c.beginPath();c.arc(tx+9,ty+9,6,0,7);c.fill()}
  else if(k<.8){for(let i=0;i<6;i++)R(b.x+10+(i%3)*14,b.y+10+(i/3|0)*12,10,8,'#3a3a40')}
  else{R(b.x+8,b.y+8,b.w-16,b.h-16,'#8a6a4a');for(let i=0;i<10;i++){const px=b.x+12+rnd()*(b.w-28),py=b.y+12+rnd()*(b.h-28);R(px,py,7,7,'#3f7a35');R(px+2,py+2,3,3,'#5fa84e')}}
  for(let i=0;i<2;i++){const ax=b.x+8+rnd()*(b.w-24),ay=b.y+8+rnd()*(b.h-20);R(ax,ay,12,9,'#9aa1a8');R(ax+2,ay+2,8,5,'#5a6168');R(ax+12,ay+2,3,5,'rgba(0,0,0,.3)')}
});

// marciapiede, cordoli e asfalto
const st=(w,col,dash)=>{c.setLineDash(dash||[]);c.lineWidth=w;c.strokeStyle=col;c.stroke(path)};
st(2*WALL+20,'#a9988a');st(2*WALL+20-6,'#b8a796');
for(let i=0;i<N;i+=2){const p=pts[i],a=ang[i];for(const s of[-1,1]){const o=WALL+4;R(p[0]-Math.sin(a)*o*s,p[1]+Math.cos(a)*o*s,3,3,'#9c8b7e')}}
st(2*RW+14,'#ece6da');st(2*RW+14,'#c8323c',[22,22]);
st(2*RW,'#45414c');
for(let i=0;i<26000;i++){const k=(rnd()*N)|0,p=pts[k],a=ang[k],o=(rnd()*2-1)*(RW-6),along=rnd()*24;R(p[0]-Math.sin(a)*o+Math.cos(a)*along,p[1]+Math.cos(a)*o+Math.sin(a)*along,2,2,rnd()<.5?'#4c4853':'#3e3a45')}
st(2*RW-10,'#d8d2c4');st(2*RW-14,'#45414c');
for(let i=0;i<9000;i++){const k=(rnd()*N)|0,p=pts[k],a=ang[k],o=(rnd()*2-1)*(RW-10);R(p[0]-Math.sin(a)*o,p[1]+Math.cos(a)*o,2,2,rnd()<.5?'#4b4752':'#3f3b46')}
st(3,'#e8d9a8',[26,22]);c.setLineDash([]);

// strisce pedonali e linea del traguardo
function across(i,fn){const p=pts[i];c.save();c.translate(p[0],p[1]);c.rotate(ang[i]);fn();c.restore()}
for(const fi of[.3,.62,.84])across((N*fi)|0,()=>{for(let k=-RW+12;k<RW-12;k+=14){c.fillStyle='#eee8da';c.fillRect(-14,k,28,8)}});
across(0,()=>{for(let k=-RW;k<RW;k+=8)for(let r=0;r<3;r++){c.fillStyle=((k/8+r)&1)?'#111':'#f4f4f4';c.fillRect(-12+r*8,k,8,8)}});
for(let s=0;s<6;s++){const i=(N-4-(s>>1)*5),p=pts[i],a=ang[i],o=(s%2?1:-1)*30;across(i,()=>{c.fillStyle='rgba(240,236,220,.7)';c.fillRect(-2,o-16,2,32);c.fillRect(-2,o-16,18,2);c.fillRect(-2,o+14,18,2)})}

// palme e lampioni lungo la strada
for(let i=0;i<N;i+=9){const p=pts[i],a=ang[i],s=(i/9)%2?1:-1,o=RW+34;const x=p[0]-Math.sin(a)*o*s,y=p[1]+Math.cos(a)*o*s;if(nearestFull(x,y).d>RW+24)palms.push([x,y,0])}
for(let i=4;i<N;i+=13){const p=pts[i],a=ang[i],s=(i%2)?1:-1,o=RW+18;const x=p[0]-Math.sin(a)*o*s,y=p[1]+Math.cos(a)*o*s;if(nearestFull(x,y).d>RW+10){lamps.push([x,y]);R(x-2,y-2,5,5,'#2b2b30');R(x-1,y-1,3,3,'#ffe6a0')}}
palms.forEach(([x,y])=>{
  c.fillStyle='rgba(20,10,30,.35)';c.beginPath();c.ellipse(x+16,y+7,16,9,.2,0,7);c.fill();
  const leaves=7;for(let k=0;k<leaves;k++){const a=k/leaves*Math.PI*2+rnd()*.3;for(let r=0;r<17;r+=2){R(x+Math.cos(a)*r-2,y+Math.sin(a)*r-2,4,4,r<10?'#3f7d36':'#2f6328')}R(x+Math.cos(a)*16-1,y+Math.sin(a)*16-1,3,3,'#5a9a46')}
  R(x-4,y-4,8,8,'#7a5a32');R(x-2,y-2,3,3,'#a07a48');
});

/* minimappa */
function minimap(m,mw,mh){const s=Math.min(mw/W,mh/H)*.92,ox=(mw-W*s)/2,oy=(mh-H*s)/2;return{s,ox,oy}}
return{RW,WALL,pts,ang,N,W,H,canvas:cv,ctx:c,lamps,nearest,nearestFull,minimap};
})();
