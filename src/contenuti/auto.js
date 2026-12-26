import {FACES} from './facce.js';
/* Disegno delle auto in pixel art e dati dei piloti */
const P=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
function shade(h,f){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const T=f<0?0:255,a=Math.abs(f);r=Math.round(r+(T-r)*a);g=Math.round(g+(T-g)*a);b=Math.round(b+(T-b)*a);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}
function pat(c,x,y,rows,map){rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(map[ch])P(c,x+i,y+j,1,1,map[ch])}))}
const F={A:['010','101','111','101','101'],I:['111','010','010','010','111'],T:['111','010','010','010','010'],B:['110','101','110','101','110'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['011','100','101','101','011'],P:['110','101','110','100','100'],S:['011','100','010','001','110'],U:['101','101','101','101','111'],O:['010','101','101','101','010'],1:['010','110','010','010','111'],2:['110','001','010','100','111'],4:['101','101','111','001','001'],0:['010','101','101','101','010'],3:['110','001','010','001','110'],X:['101','101','010','101','101']};
function text(c,s,cx,y,col){const W=s.length*4-1,x=cx-(W>>1);[...s].forEach((ch,i)=>F[ch].forEach((r,j)=>[...r].forEach((b,k)=>{if(b==='1')P(c,x+i*4+k,y+j,1,1,col)})))}

/* forme: ws=parabrezza, rs..re=tetto, re..rwe=lunotto */
const SH={
 sedan:{w:24,l:62,ws:17,rs:23,re:41,rwe:46},
 coupe:{w:24,l:58,ws:18,rs:24,re:34,rwe:41},
 sport:{w:24,l:58,ws:21,rs:27,re:35,rwe:39,taper:1},
 muscle:{w:28,l:64,ws:22,rs:28,re:42,rwe:47},
 compact:{w:24,l:48,ws:11,rs:17,re:33,rwe:37},
 van:{w:28,l:68,ws:5,rs:10,re:66,rwe:66},
 minivan:{w:28,l:66,ws:10,rs:16,re:59,rwe:62},
 wagon:{w:24,l:66,ws:17,rs:23,re:58,rwe:61},
 cabrio:{w:24,l:58,ws:17,rs:20,re:38,rwe:38,open:1},
 pickup:{w:28,l:66,ws:15,rs:21,re:33,rwe:35,bed:[38,62]},
 jeep:{w:28,l:56,ws:13,rs:16,re:48,rwe:48,spare:1},
};

function car(c,v,t){
  const s=SH[v.shape],w=s.w,l=s.l,x0=20-w/2,y0=Math.round((72-l)/2)+2,cx=20;
  const B=v.body,Bl=shade(B,.3),Bd=shade(B,-.3),Bdd=shade(B,-.55),G=v.glass||'#1f2d4a';
  const g={c,t,v,x0,y0,w,l,cx,ws:y0+s.ws,rs:y0+s.rs,re:y0+s.re,rwe:y0+s.rwe,end:y0+l,B,Bl,Bd,Bdd,G,s};
  if(v.alpha)c.globalAlpha=v.alpha;
  const fa=y0+Math.round(l*.2)-5,ra=y0+Math.round(l*.8)-6,big=v.big?1:0;
  for(const ty of[fa,ra])for(const tx of[x0-2-big,x0+w-2]){P(c,tx,ty-big,4+big,11+big*2,'#121212');for(let k=1;k<11+big*2;k+=2)P(c,tx<cx?tx:tx+3+big,ty-big+k,1,1,'#333')}
  for(let r=0;r<l;r++){
    let ins=r<3?[3,1,0][r]:(r>l-3?[0,1,3][r-(l-3)]:0);
    if(s.taper&&r<8)ins=Math.max(ins,Math.round((8-r)/3));
    const y=y0+r,xa=x0+ins,ww=w-2*ins;
    P(c,xa,y,ww,1,B);P(c,xa,y,2,1,Bl);P(c,xa+ww-3,y,3,1,Bd);
  }
  if(!v.noCrease&&s.ws>8){P(c,cx-4,y0+3,1,s.ws-5,shade(B,.14));P(c,cx+3,y0+3,1,s.ws-5,shade(B,-.12))}
  P(c,x0+3,y0,w-6,1,Bdd);
  P(c,cx-4,y0+1,8,2,'#151515');for(let i=0;i<4;i++)P(c,cx-3+i*2,y0+1,1,1,'#4a4a4a');
  for(const hx of[x0+1,x0+w-5]){P(c,hx,y0+1,4,2,'#ffe9a0');P(c,hx+1,y0+1,2,1,'#fff')}
  P(c,x0-2,g.ws+1,2,2,Bd);P(c,x0+w,g.ws+1,2,2,Bd);
  for(let r=0;r<s.rs-s.ws;r++){const y=g.ws+r,ins=r===0?4:3;P(c,x0+ins,y,w-2*ins,1,shade(G,.28-r*.07))}
  for(let r=1;r<4&&r<s.rs-s.ws;r++)P(c,x0+5+r,g.ws+r,2,1,'rgba(255,255,255,.3)');
  if(!s.open){
    const R=v.roof||shade(B,.06);
    for(let y=g.rs;y<g.re;y++){P(c,x0+3,y,w-6,1,R);P(c,x0+3,y,1,1,shade(R,.3));P(c,x0+w-4,y,1,1,shade(R,-.3))}
    P(c,x0+2,g.ws+2,1,g.rwe-g.ws-2,G);P(c,x0+w-3,g.ws+2,1,g.rwe-g.ws-2,shade(G,-.2));
    for(let y=g.re;y<g.rwe;y++)P(c,x0+4,y,w-8,1,shade(G,-.1+(y-g.re)*.06));
  }else{P(c,x0+3,g.rs,w-6,g.re-g.rs,'#3b2a22');P(c,x0+3,g.rs,w-6,1,'#24170f')}
  if(s.bed){for(let y=y0+s.bed[0];y<y0+s.bed[1];y++)P(c,x0+3,y,w-6,1,(y-y0)%4?shade(B,-.45):shade(B,-.3));P(c,x0+3,y0+s.bed[0]-1,w-6,1,Bdd)}
  for(const hx of[x0+1,x0+w-5]){P(c,hx,g.end-3,4,2,'#b00020');P(c,hx+1,g.end-3,2,1,'#ff4d5e')}
  P(c,x0+3,g.end-1,w-6,1,Bdd);P(c,x0+6,g.end,2,1,'#8d8d8d');
  if(s.spare){P(c,cx-5,g.end,10,4,'#151515');P(c,cx-3,g.end+1,6,2,'#2d2d2d');P(c,cx-1,g.end+1,2,2,'#888')}
  (v.deco||[]).forEach(f=>f(g));
  c.globalAlpha=1;
}

/* decorazioni */
const D={
 stripes:(col,wd=2)=>g=>{for(const[a,b]of[[g.y0+2,g.ws],[g.rs,g.re],[g.rwe,g.end-3]])if(b>a){P(g.c,g.cx-1-wd,a,wd,b-a,col);P(g.c,g.cx+1,a,wd,b-a,col)}},
 side:(col,off=0)=>g=>{P(g.c,g.x0+off,g.y0+5,1,g.l-10,col);P(g.c,g.x0+g.w-1-off,g.y0+5,1,g.l-10,col)},
 lightbar:(a,b,dy=2)=>g=>{const on=(g.t>>2)%2,y=g.rs+dy;P(g.c,g.cx-7,y,14,4,'#0b0b0b');P(g.c,g.cx-6,y+1,5,2,on?a:shade(a,-.6));P(g.c,g.cx+1,y+1,5,2,on?shade(b,-.6):b);P(g.c,g.cx-1,y+1,2,2,'#eee')},
 crates:(n=2)=>g=>{for(let i=0;i<n;i++){const y=g.rs+3+i*11,x=g.x0+6;P(g.c,x,y,g.w-12,9,'#a8743a');P(g.c,x,y,g.w-12,1,'#c99350');P(g.c,x,y+4,g.w-12,1,'#7a5226');P(g.c,x+7,y,1,9,'#7a5226');P(g.c,x+2,y+1,3,3,'#e63946');P(g.c,x+9,y+5,3,3,'#f4a261');P(g.c,x+10,y+1,4,2,'#e9c46a');P(g.c,x+2,y+6,3,2,'#90be6d')}},
 leaves:(pts,col='#2f5d22')=>g=>pts.forEach(([dx,dy])=>pat(g.c,g.x0+dx,g.y0+dy,['..g..','g.g.g','.ggg.','..g..','..g..'],{g:col})),
 word:(s,col,dy,bg)=>g=>{if(bg){const W=s.length*4+1;P(g.c,g.cx-(W>>1)-1,g.y0+dy-1,W+1,7,bg)}text(g.c,s,g.cx,g.y0+dy,col)},
 hearts:(pts,col)=>g=>pts.forEach(([dx,dy])=>pat(g.c,g.x0+dx,g.y0+dy,['.r.r.','rrrrr','.rrr.','..r..'],{r:col})),
 cross:(col,dy)=>g=>{const y=g.y0+dy;P(g.c,g.cx-2,y,4,12,col);P(g.c,g.cx-6,y+4,12,4,col)},
 syringe:()=>g=>{const x=g.x0+g.w-7,y=g.rs+4;P(g.c,x,y+3,4,16,'#bfe3ff');P(g.c,x+1,y+9,2,9,'#2f8ee0');P(g.c,x-1,y+19,6,1,'#777');P(g.c,x+1,y+20,2,4,'#777');P(g.c,x-1,y+24,6,1,'#999');P(g.c,x+1,y,2,3,'#d0d0d0');P(g.c,x+1,y-3,1,3,'#eee')},
 tapes:()=>g=>{const c=g.c;P(c,g.x0+5,g.y0+3,3,g.ws-g.y0-4,'#2a7de1');P(c,g.x0+g.w-8,g.y0+3,3,g.ws-g.y0-4,'#ff5fa2');P(c,g.x0+3,g.rs+8,g.w-6,3,'#ff5fa2');P(c,g.x0+3,g.rs+22,g.w-6,3,'#2a7de1');P(c,g.cx-1,g.rs+8,2,17,'#2a7de1')},
 laces:(dy,n=4,col='#222')=>g=>{for(let r=0;r<n;r++){const y=g.y0+dy+r*3;P(g.c,g.cx-5,y,3,1,col);P(g.c,g.cx+2,y,3,1,col);P(g.c,g.cx-2,y+1,4,1,col);P(g.c,g.cx-6,y,1,1,'#bbb');P(g.c,g.cx+5,y,1,1,'#bbb')}},
 referee:()=>g=>{for(let i=5;i<g.l-5;i+=2){P(g.c,g.x0,g.y0+i,3,1,'#111');P(g.c,g.x0+g.w-3,g.y0+i,3,1,'#111')}},
 soles:(col)=>g=>{P(g.c,g.x0+1,g.y0+1,g.w-2,2,col);P(g.c,g.x0+1,g.end-4,g.w-2,2,col)},
 gloves:(col)=>g=>{for(const gx of[g.x0-2,g.x0+g.w-6]){P(g.c,gx,g.y0-1,8,6,col);P(g.c,gx+1,g.y0-2,6,1,col);P(g.c,gx+1,g.y0,3,2,shade(col,.4));P(g.c,gx,g.y0+5,8,2,'#f1f1f1');P(g.c,gx+2,g.y0+2,4,1,shade(col,-.3))}},
 wrap:(col)=>g=>{for(let y=g.rs+1;y<g.re;y+=3)P(g.c,g.x0+3,y,g.w-6,1,col)},
 ticks:(dy,col='#b6bdc6')=>g=>{for(const ox of[g.cx-8,g.cx-1])pat(g.c,ox,g.y0+dy,['......d','.....d.','d...d..','.d.d...','..d....'],{d:col})},
 flames:(a,b)=>g=>{for(const[fx,s]of[[g.x0,1],[g.x0+g.w-1,-1]]){P(g.c,fx,g.y0+4,1,12,a);P(g.c,fx+s,g.y0+6,1,9,a);P(g.c,fx+2*s,g.y0+8,1,6,b);P(g.c,fx+3*s,g.y0+10,1,3,b)}},
 led:(dy,col)=>g=>{P(g.c,g.cx-1,g.y0+dy,3,3,'#111');P(g.c,g.cx,g.y0+dy+1,1,1,(g.t>>3)%2?col:shade(col,-.6))},
 binary:()=>g=>{'10110010110'.split('').forEach((b,i)=>{const col=b==='1'?'#333':'#a8a294';P(g.c,g.x0,g.y0+14+i*3,1,2,col);P(g.c,g.x0+g.w-1,g.y0+14+i*3,1,2,col)})},
 vents:(dy,n=3)=>g=>{for(let i=0;i<n;i++)P(g.c,g.x0+5,g.y0+dy+i*2,g.w-10,1,'#1a1a1a')},
 sphere:()=>g=>{const m=g.y0+Math.round(g.l/2),c=g.c;for(let r=m;r<g.end-2;r++){const ins=r>g.end-4?[1,3][r-(g.end-3)]||0:0;P(c,g.x0+ins+2,r,g.w-4-2*ins,1,'#f1f1f1')}P(c,g.x0,m-1,g.w,2,'#111');P(c,g.cx-4,m-4,8,8,'#111');P(c,g.cx-3,m-3,6,6,'#fafafa');P(c,g.cx-2,m-2,4,4,'#d8d8d8');P(c,g.cx-1,m-1,2,2,'#fff');for(let y=m+1;y<g.rwe;y++)P(c,g.x0+4,y,g.w-8,1,shade(g.G,-.1))},
 spoiler:(col)=>g=>{P(g.c,g.x0-1,g.end-6,g.w+2,3,col);P(g.c,g.x0-1,g.end-6,g.w+2,1,shade(col,.35));P(g.c,g.x0+4,g.end-3,2,1,'#222');P(g.c,g.x0+g.w-6,g.end-3,2,1,'#222')},
 bullbar:()=>g=>{P(g.c,g.x0,g.y0-3,g.w,2,'#8a8a8a');P(g.c,g.x0,g.y0-3,g.w,1,'#c4c4c4');P(g.c,g.x0+5,g.y0-2,1,2,'#666');P(g.c,g.x0+g.w-6,g.y0-2,1,2,'#666')},
 rack:(col='#777')=>g=>{P(g.c,g.x0+4,g.rs+2,1,g.re-g.rs-4,col);P(g.c,g.x0+g.w-5,g.rs+2,1,g.re-g.rs-4,col);for(let y=g.rs+4;y<g.re-3;y+=8)P(g.c,g.x0+4,y,g.w-8,1,col)},
 cart:()=>g=>pat(g.c,g.cx-6,g.rs+6,['k...........','kkkkkkkkkkk.','.kwkwkwkwkk.','.kkkkkkkkkk.','.kwkwkwkwk..','..kkkkkkkk..','..rrrrrrr...','..ss....ss..'],{k:'#cfd6dd',w:'#6b7680',r:'#e63946',s:'#222'}),
 plants:()=>g=>{for(const[dx,dy]of[[5,40],[13,40],[5,50],[13,50],[9,45],[9,55]]){P(g.c,g.x0+dx+1,g.y0+dy+2,5,4,'#8b5a2b');pat(g.c,g.x0+dx,g.y0+dy-2,['..g..','g.g.g','.ggg.','ggggg'],{g:'#3a8a2a'})}},
 stacks:()=>g=>{for(const sx of[g.x0+3,g.x0+g.w-5]){P(g.c,sx,g.rs-1,2,6,'#d9d9d9');P(g.c,sx,g.rs-1,2,1,'#555')}},
 bolts:(col)=>g=>{for(const[dx,dy]of[[3,4],[g.w-9,4],[3,g.l-17],[g.w-9,g.l-17]])pat(g.c,g.x0+dx,g.y0+dy,['...yy','..yy.','.yyyy','..yy.','.yy..','yy...'],{y:col})},
 spheres:()=>g=>{for(let i=0;i<6;i++){const x=g.x0+6+(i%2)*10,y=g.rs+5+(i>>1)*12;P(g.c,x,y,6,6,'#111');P(g.c,x+1,y+1,4,2,'#e5383b');P(g.c,x+1,y+3,4,2,'#f1f1f1');P(g.c,x+2,y+2,2,2,'#fff')}},
 blocks:()=>g=>{const c=g.c;P(c,g.x0+2,g.y0+4,g.w-4,6,'#d62828');P(c,g.x0+3,g.rs,g.w-6,4,'#1d3557');P(c,g.x0+2,g.rwe+1,g.w-4,4,'#1d3557');P(c,g.x0,g.y0+16,2,14,'#d62828');P(c,g.x0+g.w-2,g.y0+16,2,14,'#d62828')},
 lid:()=>g=>{const c=g.c;P(c,g.x0,g.y0+8,g.w,1,'#7a3b00');P(c,g.x0,g.end-8,g.w,1,'#7a3b00');P(c,g.x0+2,g.rs+3,g.w-4,1,'#fff3e0');text(c,'42',g.cx,g.rs+6,'#1a1a1a')},
 ropes:()=>g=>{const c=g.c,cols=['#e63946','#f1f1f1','#2a7de1'];cols.forEach((col,i)=>{P(c,g.x0+2+i,g.rs-2+i,g.w-4-2*i,1,col);P(c,g.x0+2+i,g.re+1-i,g.w-4-2*i,1,col);P(c,g.x0+2+i,g.rs-2+i,1,g.re-g.rs+3-2*i,col);P(c,g.x0+g.w-3-i,g.rs-2+i,1,g.re-g.rs+3-2*i,col)});for(const[x,y]of[[g.x0+1,g.rs-3],[g.x0+g.w-3,g.rs-3],[g.x0+1,g.re],[g.x0+g.w-3,g.re]])P(c,x,y,2,3,'#ddd')},
 belt:()=>g=>{const y=g.rs+2,c=g.c;P(c,g.x0,y,g.w,4,'#c1121f');P(c,g.x0,y,g.w,1,'#e5383b');P(c,g.cx-3,y-1,6,6,'#d4a017');P(c,g.cx-2,y,4,4,'#1a1a1a');P(c,g.cx-1,y+1,2,2,'#d4a017')},
 table:()=>g=>{const c=g.c;P(c,g.x0+4,g.rs+3,g.w-8,g.re-g.rs-6,'#2ec4b6');P(c,g.x0+4,g.rs+3,g.w-8,1,'#7ee8df');P(c,g.cx-2,g.rs+6,4,3,'#0b3d3a');P(c,g.x0+5,g.rs+22,g.w-10,6,'#f1f1f1');P(c,g.x0+5,g.rs+24,g.w-10,1,'#cfd8dc')},
 spine:()=>g=>{for(let y=g.y0+3;y<g.end-4;y+=4){if(y>=g.ws&&y<g.rs)continue;if(y>=g.re&&y<g.rwe)continue;P(g.c,g.cx-3,y,6,2,'#f1e9d2');P(g.c,g.cx-1,y+2,2,1,'#c9bfa3')}},
 curtains:()=>g=>{const c=g.c;P(c,g.x0+2,g.ws+3,1,g.re-g.ws-4,'#ff8fab');P(c,g.x0+g.w-3,g.ws+3,1,g.re-g.ws-4,'#ff8fab');pat(c,g.cx-4,g.end-12,['.rr.rr.','rrrrrrr','.rrrrr.','..rrr..','...r...'],{r:'#ffb3c6'})},
 disco:()=>g=>{const x=g.cx-3,y=g.rs+2;P(g.c,x,y,6,6,'#cfd6dd');P(g.c,x+1,y+1,2,2,'#fff');P(g.c,x+3,y+3,2,2,'#8d99ae');(g.t>>2)%2&&P(g.c,x+4,y+1,1,1,'#fff')},
 lips:(pts)=>g=>pts.forEach(([dx,dy])=>pat(g.c,g.x0+dx,g.y0+dy,['.rr.rr.','rrrrrrr','.rrrrr.'],{r:'#c9184a'})),
 roses:()=>g=>{for(const dx of[5,g.w-8])pat(g.c,g.x0+dx,g.ws+5,['.rr','rrr','.g.'],{r:'#d00000',g:'#2d6a4f'})},
 batten:()=>g=>{for(let i=0;i*4<g.l-12;i++){const col=i%2?'#ffd60a':'#2b9348';P(g.c,g.x0,g.y0+6+i*4,2,4,col);P(g.c,g.x0+g.w-2,g.y0+6+i*4,2,4,col)}},
 vial:()=>g=>{const x=g.cx-3,y=g.rs+4;P(g.c,x,y,6,3,'#adb5bd');P(g.c,x,y+3,6,14,'#e0f7ff');P(g.c,x+1,y+8,4,8,'#00b4d8');P(g.c,x+1,y+4,1,10,'#fff')},
 bandaid:()=>g=>{const y=g.y0+5;P(g.c,g.cx-8,y,16,5,'#e9b98a');P(g.c,g.cx-3,y+1,6,3,'#f7dcc0');for(const dx of[-7,-5,4,6])P(g.c,g.cx+dx,y+2,1,1,'#c98f5a')},
 ghost:()=>g=>{const c=g.c,y=g.rs+3;P(c,g.cx-5,y,3,4,'#111');P(c,g.cx+2,y,3,4,'#111');P(c,g.cx-2,y+6,4,3,'#111')},
 glow:(col)=>g=>{const c=g.c;c.globalAlpha=.25+.15*((g.t>>2)%2);P(c,g.x0-2,g.y0-1,g.w+4,g.l+2,col);c.globalAlpha=g.v.alpha||1},
 code:()=>g=>{const c=g.c,rows=[[0,6],[2,9],[2,4],[0,7],[2,10],[4,5],[0,3]];rows.forEach(([ix,len],i)=>{const y=g.y0+3+i*2;if(y<g.ws)P(c,g.x0+4+ix,y,len,1,'#39ff14')});for(let i=0;i<3;i++)P(c,g.x0+4+(i%2)*2,g.rwe+1+i*2,8-i*2,1,'#39ff14');(g.t>>3)%2&&P(c,g.x0+14,g.y0+15,2,2,'#39ff14')},
 coperchio:()=>g=>{const c=g.c,cx=g.cx,cy=(g.rs+g.re)>>1,r=Math.min(10,(g.w>>1)-2);
  for(let y=-r;y<=r;y++){const w=Math.round(Math.sqrt(r*r-y*y));P(c,cx-w,cy+y,w*2,1,'#c0c7d0')}
  for(let y=-r+2;y<=r-2;y++){const w=Math.round(Math.sqrt((r-2)**2-y*y));P(c,cx-w,cy+y,w*2,1,'#d9dee4')}
  P(c,cx-3,cy-1,6,3,'#1a1a1a');P(c,cx-2,cy,4,1,'#5a5a5a');P(c,cx-r+2,cy-r+3,3,1,'#fff')},
 manici:()=>g=>{const c=g.c,cy=(g.rs+g.re)>>1;for(const x of[g.x0-3,g.x0+g.w])P(c,x,cy-2,3,5,'#1a1a1a')},
 vapore:()=>g=>{const s=(g.t>>2)%3;for(let i=0;i<3;i++)P(g.c,g.cx-4+i*3,g.y0-2-((i+s)%3)*3,2,2,'rgba(255,255,255,.65)')},
 mestolo:()=>g=>{const c=g.c;P(c,g.x0+g.w-6,g.y0-9,2,12,'#d62828');P(c,g.x0+g.w-8,g.y0-12,6,4,'#9aa1aa');P(c,g.x0+g.w-7,g.y0-11,4,2,'#d9dee4')},
 rame:()=>g=>{const c=g.c;for(const x of[g.x0+1,g.x0+g.w-3]){P(c,x,g.y0+7,2,g.l-14,'#b5652b');P(c,x,g.y0+7,1,g.l-14,'#e8a46a');for(let y=g.y0+12;y<g.end-8;y+=12)P(c,x-1,y,4,2,'#7a3f15')}},
 pericolo:(dy)=>g=>pat(g.c,g.cx-5,g.y0+dy,['.....y.....','....yyy....','...yykyy...','...ykkyy...','..yykyyyy..','..yyykkyy..','.yyyykyyyy.','.yyyykyyyy.','yyyyyyyyyyy'],{y:'#ffd60a',k:'#111'}),
 fulmini:(col)=>g=>{for(const[dx,dy]of[[3,g.rs-g.y0+2],[g.w-9,g.rs-g.y0+2],[3,g.re-g.y0-8],[g.w-9,g.re-g.y0-8]])pat(g.c,g.x0+dx,g.y0+dy,['...yy','..yy.','.yyyy','..yy.','.yy..','yy...'],{y:col})},
 cavi:()=>g=>{['#e63946','#2a7de1','#ffd60a','#2b9348'].forEach((col,i)=>{const x=g.x0+5+i*4,sw=((g.t>>2)+i)%2;for(let k=0;k<7;k++)P(g.c,x+(k>3?sw:0),g.end-2+k,1,1,col)})},
 servers:()=>g=>{const c=g.c;for(let r=0;r<6;r++){const y=g.rs+3+r*8;P(c,g.x0+4,y,g.w-8,6,'#1c1c1c');P(c,g.x0+4,y,g.w-8,1,'#3a3a3a');for(let k=0;k<5;k++){const on=((g.t>>1)+r*3+k*5)%7<4;P(c,g.x0+6+k*3,y+3,1,1,on?(k%3?'#39ff14':'#ff9f1c'):'#2a2a2a')}}},
};

const PILOTS=[
 {p:'Gungui',c:'#8fd16a',u:'Fumata Verde',fx:'smoke',v:[
  {n:'Il Fumone',d:'Furgoncino hippie verde salvia, cassette di frutta sul tetto, foglie sui fianchi.',shape:'van',body:'#8fae7e',roof:'#9cbc8a',deco:[D.crates(3),D.leaves([[2,2],[21,2],[3,48],[20,48]])]},
  {n:'Il Furgone della Spesa',d:'Furgone delle consegne bianco e rosso, con un carrello della spesa legato sul tetto.',shape:'van',body:'#f1f1f1',roof:'#e9ecef',deco:[D.side('#d62828',0),D.side('#d62828',1),D.cart(),D.word('SPESA','#d62828',40),D.leaves([[12,57]],'#2f8f2a')]},
  {n:'Il Raccolto',d:'Pick-up verde bosco su gomme grosse, piante in vaso nel cassone e scarichi verticali.',shape:'pickup',body:'#2d6a4f',big:1,deco:[D.stacks(),D.plants(),D.leaves([[12,4]],'#95d5b2')]},
 ]},
 {p:'Porcelli',c:'#4d7dff',u:'Posto di Blocco',v:[
  {n:'La Gazzella',d:'Berlina blu notte con la striscia rossa sui fianchi e il lampeggiante sul tetto.',shape:'sedan',body:'#16204a',deco:[D.side('#d62828',0),D.lightbar('#6fb1ff','#6fb1ff',3)]},
  {n:'Il Gippone',d:'Fuoristrada blu con barra paraurti, ruota di scorta e lampeggiante: non lo ferma nessuno.',shape:'jeep',body:'#1b2a5c',big:1,deco:[D.side('#d62828',0),D.bullbar(),D.lightbar('#6fb1ff','#6fb1ff',2)]},
  {n:'Il Balente',d:'Muscle car blu notte con doppia striscia rossa, lampeggiante e 112 sul baule.',shape:'muscle',body:'#121a3d',deco:[D.stripes('#d62828'),D.lightbar('#6fb1ff','#ff4d4d',3),D.word('112','#f1f1f1',53,'#121a3d')]},
 ]},
 {p:'Jlavio',c:'#ff4b4e',u:'Sfera Cattura',v:[
  {n:'Il Collezionista',d:'Compatta tonda rossa e bianca, divisa a metà da una fascia nera con il bottone al centro.',shape:'compact',body:'#e5383b',deco:[D.sphere()]},
  {n:'La Scossa',d:'Sportiva giallo acceso con saette nere sui quattro angoli e alettone.',shape:'sport',body:'#ffd60a',deco:[D.bolts('#1a1a1a'),D.spoiler('#1a1a1a')]},
  {n:"L'Allenatore",d:'Monovolume blu con portapacchi pieno di sfere da collezione: le porta tutte con sé.',shape:'minivan',body:'#1d4e89',deco:[D.rack(),D.spheres(),D.side('#ffd60a',0)]},
 ]},
 {p:'Fabrizio',c:'#f4f4f4',u:'Pestone',v:[
  {n:'La Sneaker',d:'Sportiva bianca e bassa, lacci sul cofano, suola color para e fianchi a righe da arbitro.',shape:'sport',body:'#f4f4f4',deco:[D.referee(),D.soles('#e9d8a6'),D.laces(4,5)]},
  {n:'La Retro Runner',d:'Coupé a blocchi rosso, bianco e blu come una scarpa anni \'80, con lacci sul tetto.',shape:'coupe',body:'#f4f4f4',noCrease:1,deco:[D.blocks(),D.soles('#e9d8a6'),D.laces(26,3,'#f4f4f4')]},
  {n:'Lo Scatolone',d:'Compatta arancione a forma di scatola da scarpe, con coperchio e numero 42 sul tetto.',shape:'compact',body:'#f77f00',roof:'#fb8b24',noCrease:1,deco:[D.lid()]},
 ]},
 {p:'Jollinas',c:'#ff3b3b',u:'Calcio Rotante',v:[
  {n:'Il Guantone',d:'Muscle car nera e rossa, paraurti a guantoni e tetto fasciato con le bende.',shape:'muscle',body:'#262626',roof:'#1c1c1c',deco:[D.stripes('#d00000'),D.wrap('#e9e9e9'),D.gloves('#c1121f')]},
  {n:'Il Ring',d:'Fuoristrada con le corde del ring tese intorno al tetto e i paletti agli angoli.',shape:'jeep',body:'#3c096c',big:1,deco:[D.ropes(),D.side('#ffd60a',0)]},
  {n:'La Cintura Nera',d:'Sportiva nera con la cintura rossa da combattimento annodata sul tetto e fibbia dorata.',shape:'sport',body:'#1a1a1a',deco:[D.belt(),D.side('#c1121f',0),D.spoiler('#c1121f')]},
 ]},
 {p:'Pino Ketch',c:'#3b8cff',u:'Seduta Express',v:[
  {n:'Il Taping',d:'Station wagon bianca, piena di strisce di kinesio tape blu e rosa.',shape:'wagon',body:'#f2f4f7',deco:[D.tapes()]},
  {n:'Il Lettino',d:'Monovolume bianco e verde acqua con un lettino da massaggi sul tetto e asciugamano.',shape:'minivan',body:'#e9f5f4',deco:[D.side('#2ec4b6',0),D.side('#2ec4b6',1),D.table()]},
  {n:'La Colonna',d:'Sportiva verde acqua con una colonna vertebrale disegnata dal muso alla coda.',shape:'sport',body:'#168aad',deco:[D.spine(),D.spoiler('#f1f1f1')]},
 ]},
 {p:'Borighedda',c:'#ff4d6d',u:'Il Rimorchio',fx:'hearts',v:[
  {n:'Il Rimorchiatore',d:'Cabrio rosso fuoco con sedili a cuore e gancio di traino cromato.',shape:'cabrio',body:'#e01e37',deco:[D.hearts([[5,24],[14,24]],'#ff4d6d'),D.hearts([[10,32]],'#ff8fab'),g=>{P(g.c,g.cx-1,g.end,2,3,'#cfd6dd');P(g.c,g.cx-3,g.end+3,6,1,'#9aa4ad')}]},
  {n:'Il Love Van',d:'Furgone viola anni \'70 con tendine rosa, cuori sui fianchi e palla da discoteca sul tetto.',shape:'van',body:'#7b2cbf',roof:'#8e44d6',deco:[D.curtains(),D.disco(),D.hearts([[3,20],[20,36],[3,48]],'#ffb3c6')]},
  {n:'Il Latin Lover',d:'Coupé bianca e rosa con baci di rossetto sul cofano e rose sui sedili.',shape:'coupe',body:'#fde2e4',deco:[D.lips([[5,5],[13,10],[6,13]]),D.side('#ff4d6d',0),D.roses()]},
 ]},
 {p:'Jimmy',c:'#ff5964',u:'Vaccinazione di Massa',v:[
  {n:'Il Pronto Soccorso',d:'Monovolume bianco con croce rossa sul tetto e una siringa gigante come antenna.',shape:'minivan',body:'#fbfbfb',deco:[D.cross('#e63946',22),D.syringe()]},
  {n:"L'Ambulanza Turbo",d:'Furgone a scacchi giallo-verdi come le ambulanze vere, lampeggiante e alettone.',shape:'van',body:'#fbfbfb',deco:[D.batten(),D.lightbar('#4d9dff','#4d9dff',2),D.cross('#2b9348',30),D.spoiler('#2b9348')]},
  {n:'Il Richiamo',d:'Compatta azzurra con una fiala gigante sul tetto e un cerotto sul cofano.',shape:'compact',body:'#90e0ef',deco:[D.vial(),D.bandaid()]},
 ]},
 {p:'Dm5',c:'#ffd000',u:'Visualizzato',v:[
  {n:"L'Ultimo Accesso",d:'Berlina grigio scuro con fiamme gialle sui fianchi, vetri neri e due spunte grigie.',shape:'sedan',body:'#4a4f55',glass:'#060606',deco:[D.flames('#ffd000','#ff9f00'),D.ticks(28)]},
  {n:'Il Fantasma',d:'Sportiva bianca e semitrasparente che brilla, con occhi da fantasma sul tetto.',shape:'sport',body:'#e8f1ff',glass:'#9fb3c8',alpha:.8,deco:[D.glow('#cfe3ff'),D.ghost(),D.ticks(46,'#7d8794')]},
  {n:'La Finanza',d:'Muscle car grigio-verde con strisce gialle, lampeggiante e GDF sul cofano.',shape:'muscle',body:'#4b5a4a',deco:[D.side('#ffd000',0),D.side('#ffd000',1),D.stripes('#ffd000',1),D.lightbar('#6fb1ff','#6fb1ff',3),D.word('GDF','#ffd000',12,'#2f3a2e'),D.ticks(54,'#d0d6dc')]},
 ]},
 {p:'Marcolino',c:'#39ff14',u:'Virus',v:[
  {n:'Il Compilatore',d:'Coupé squadrata grigio PC anni \'90, SUDO sul cofano, prese d\'aria e LED verde.',shape:'coupe',body:'#cfcabd',noCrease:1,deco:[D.word('SUDO','#1a1a1a',6),D.vents(44),D.led(27,'#39ff14'),D.binary()]},
  {n:'Il Terminale',d:'Sportiva nera con righe di codice verde sul cofano e il cursore che lampeggia.',shape:'sport',body:'#111111',glass:'#0f2a12',noCrease:1,deco:[D.code(),D.side('#39ff14',0)]},
  {n:'Il Server',d:'Furgone nero con un armadio di server sul tetto e lucine che lampeggiano.',shape:'van',body:'#1b1b1f',roof:'#141418',deco:[D.servers(),D.side('#39ff14',0)]},
 ]},
 {p:'Bubu',c:'#ffd60a',u:'Cortocircuito',fx:'sparks',v:[
  {n:'Il Quadro Elettrico',d:'Muscle car grigio metallizzato: fulmini gialli, tubi di rame sui fianchi, cartello di pericolo, BUBU sul baule e cavi colorati che penzolano.',shape:'muscle',body:'#8d99ae',roof:'#7b879c',deco:[D.rame(),D.fulmini('#ffd60a'),D.pericolo(6),D.word('BUBU','#ffd60a',53,'#1a1a1a'),D.cavi()]},
 ]},
 {p:'Bitt1',c:'#e9c46a',u:'Culurgiones',fx:'steam',v:[
  {n:'La Pentola',d:'Compatta tonda d\'acciaio a forma di pentola: coperchio lucido con il pomello, manici neri sui fianchi, vapore che esce, un mestolo rosso davanti e BITT1 sul retro.',shape:'compact',body:'#9aa3ad',roof:'#8a939d',deco:[D.manici(),D.coperchio(),D.vapore(),D.mestolo(),D.word('BITT1','#1a1a1a',42,'#d9dee4')]},
 ]},
];


/* ---- auto scelte per ogni pilota ---- */
const PICK=[2,2,0,1,2,1,2,0,1,1,0,0];
const KEY=['gungui','porcelli','jlavio','fabrizio','jollinas','pino','borighedda','jimmy','dm5','marcolino','bubu','bitt1'];
const ST=[[2,3,5],[3,4,3],[4,3,3],[4,5,1],[3,3,4],[2,4,4],[5,2,3],[3,2,5],[4,4,2],[5,3,2],[3,3,4],[3,4,3]];
const UD=['Si lascia dietro una nube di fumo verde: chi lo segue ci finisce dentro, vede appannato e rallenta.',
 'Sirena e paletta: le auto intorno a lui si ritrovano le ganasce, sterzano male e rallentano.',
 "Lancia una sfera sull'auto davanti: resta chiusa dentro, ferma in pista, per 3 secondi.",
 'Una sneaker gigante cade dal cielo e schiaccia le auto davanti a lui: piatte e lente per qualche secondo.',
 'La sua auto fa un giro di 360° su se stessa e scaraventa via tutte le auto intorno.',
 'Ripara del tutto la sua auto e per qualche secondo le dà più velocità e resistenza ai colpi.',
 "Aggancia l'auto più vicina con un cavo a cuore: la rallenta e la tiene dietro di lei.",
 'Siringhe a ricerca su tutte le auto davanti: diventano lente e intontite. Lui è immune ai malus per qualche secondo.',
 'Sparisce come nei gruppi WhatsApp: diventa un fantasma con due spunte grigie, attraversa le auto e nessuno può colpirlo.',
 'Le 5 auto davanti a lui vanno in tilt: comandi invertiti e schermo che glitcha per qualche secondo.',
 'Una scarica elettrica salta da un\'auto all\'altra, fino a 4 auto vicine: il motore si spegne per un attimo e perdono velocità.',
 'Lancia a ventaglio tre culurgiones bollenti verso le auto davanti: chi viene centrato scivola sul ripieno e perde aderenza per qualche secondo.'];
const CARS=PILOTS.map((p,i)=>({p:p.p,ui:p.c,fx:p.fx,u:p.u,ud:UD[i],v:p.v[PICK[i]],hw:SH[p.v[PICK[i]].shape].w/2,hl:SH[p.v[PICK[i]].shape].l/2,a:ST[i][0],m:ST[i][1],r:ST[i][2],face:FACES[KEY[i]]}));

export {P,shade,pat,text,car,PILOTS,CARS};
