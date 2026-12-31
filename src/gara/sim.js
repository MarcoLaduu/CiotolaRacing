/* Simulazione della gara: fisica, armi, monete, giri. Niente grafica e niente DOM:
   gira uguale in locale, sull'host di una lobby online o sulla TV. La grafica legge lo stato e gli eventi. */
import {CARS} from '../contenuti/auto.js';
import {Pista as T,pts,ang,N,RW,WALL,pistaSalvata,giriDi} from '../contenuti/pista.js';
import * as A from '../contenuti/arena.js';
import {ARMI} from '../contenuti/armi.js';
const TUTTE=ARMI.map(a=>a.id);

export const MAXS=380;
/* acceleratore automatico: da quale curvatura inizia a rallentare, quanto, e il massimo */
export const K_AUTO=[.9,.3,.2];
export const MGS={leggera:{rate:.075,dmg:4,speed:950,life:.55,heat:.065,scl:1},pesante:{rate:.06,dmg:6,speed:1080,life:.55,heat:.085,scl:1.5}};
export const CD={pompa:.8,mine:1.4,chiodi:4,molotov:3,granate:2.2,razzi:3.5};
export const BONUS=[15,10,6,3,3,3,3,3,3,3];
const COOL=.55;
/* un'arma sola: le mitragliatrici sparano a raffica (pri), le altre hanno una ricarica (sec) */
const PARI={dmg:1,cd:1,r:1,heat:1};
const armaCar=a=>MGS[a]?{arma:a,pri:a,sec:null}:{arma:a,pri:null,sec:a};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
export const NOINPUT={thr:0,brk:0,steer:0,hb:0,fire:0,alt:0,ult:0};
/* mosse finali: una per pilota, nell'ordine di CARS */
export const MOSSE=['fumo','blocco','sfera','pestone','calcio','seduta','rimorchio','vaccino','visualizzato','virus','corto','culurgiones'];
/* stati temporanei (secondi): nell'ordine in cui viaggiano in rete */
export const FX=['blind','ganasce','preso','piatto','giro','cura','traino','vacc','immune','ghost','tilt','scossa','unto'];
/* valore di ogni punto di statistica: base + punti × passo */
export const COEF={acc:[220,48],grip:[7,.9],turn:[2.35,.13],hp:[100,9]};
const ULT_T=60;
/* la derapata carica anche la mossa finale: [extra mentre si deriva (0,35 = +35% della carica normale), bonus al mini-turbo di livello 1, di livello 2] */
export const ULT_DRIFT=[.35,.01,.025];
/* il computer non deriva mai: in curva stretta a buona velocità gli conto una derapata "virtuale" (sterzo minimo, velocità minima), così la carica extra vale per tutti */
const FINTA=[.35,170];
/* la gara finisce per tutti quando arrivano i primi PODIO: gli altri restano nella posizione che hanno in quel momento */
export const PODIO=3;
/* contromano: secondi di fila prima dell'avviso, e sotto quanti si spegne */
const CONTRO=[.9,.3];
/* derapata: [slittamento minimo, velocità minima, s per il livello 1, s per il livello 2]; turbo: [moltiplicatore, durata, spinta] per livello */
export const DRIFT=[90,150,.6,1.4],TURBO=[null,[1.12,.5,30],[1.18,.8,60]];
/* sterrato delle scorciatoie: velocità massima rispetto all'asfalto */
export const STERRATO=.59;
/* livelli del computer (via: quanto spesso prende una scorciatoia) */
export const LIVELLI={
  facile: {nome:'FACILE', skill:[.90,.98],linea:0,frenata:.55,cap:.5, mira:.12,armi:0,urto:0,schiva:0,ult:0,via:.15},
  normale:{nome:'NORMALE',skill:[.96,1.0],linea:1,frenata:.48,cap:.46,mira:.15,armi:1,urto:0,schiva:1,ult:1,via:.4},
  cattivo:{nome:'CATTIVO',skill:[.99,1.02],linea:1,frenata:.42,cap:.42,mira:.2,armi:2,urto:1,schiva:1,ult:2,via:.6},
};
export function livelloSalvato(){try{const l=localStorage.getItem('ciotola_diff');if(LIVELLI[l])return l}catch(e){}return 'normale'}
/* modalità di gara. retro: si corre in retromarcia, col muso rivolto all'indietro */
export const MODI={corsa:{nome:'CORSA',retro:false},retro:{nome:'RETROMARCIA',retro:true},arena:{nome:'ARENA',retro:false,arena:true}};
/* dove si gioca: l'arena ha il suo campo, le altre modalità la pista scelta */
export const campo=(modo,pista)=>Object.hasOwn(MODI,modo)&&MODI[modo].arena?A.ARENA.id:pista;
/* arena: [carica delle mosse, uguale per tutti; secondi entro cui un'uccisione delle trappole, del muro o di sé stessi va all'ultimo che ti ha colpito] */
const REGOLE=[1.6,4];
export function modoSalvato(){try{const m=localStorage.getItem('ciotola_modo');if(Object.hasOwn(MODI,m))return m}catch(e){}return 'corsa'}
export function salvaModo(m){try{localStorage.setItem('ciotola_modo',m)}catch(e){}}
/* in retromarcia: velocità massima e tenuta rispetto alla marcia avanti */
export const RETRO=[.85,.85];
/* bilanciamento: velocità di carica di ogni mossa (1 = circa un minuto) */
/* Fumata Verde: [raggio, distanza dietro all'auto, durata] · Cortocircuito: [primo salto, salti successivi, durata, danno] */
const NUBE=[220,110,6.5],SCOSSA=[300,250,2.2,14];
export const CARICA={fumo:2.3,blocco:1.9,sfera:1.35,pestone:1.25,calcio:.7,seduta:.5,rimorchio:.85,vaccino:.6,visualizzato:.55,virus:1.4,corto:1.1,culurgiones:1.45};
/* culurgiones di Bitt1: [quanti, apertura del ventaglio (rad), velocità, secondi di 'unto', tenuta mentre si è unti, velocità massima mentre si è unti, danno] */
export const CULURGIONI=[5,.16,820,4,.3,.6,10];

export class Sim{
  /* racers: [{id, ci, human, arma, nome}] in ordine di griglia (l'ultimo parte dietro) */
  constructor(o){const {racers}=o;
    this.modo=Object.hasOwn(MODI,o.modo)?o.modo:'corsa';this.retro=MODI[this.modo].retro;this.arena=!!MODI[this.modo].arena;
    T.usa(campo(this.modo,o.pista||pistaSalvata()));this.pista=T.id;
    this.laps=o.laps||giriDi(T.id);this.state='count';this.countT=3.6;this.raceT=0;this.clock=0;this.slowT=0;this.uid=1;
    this.bullets=[];this.proj=[];this.hz=[];this.coins=[];this.ev=[];
    this.diff=LIVELLI[o.diff]?o.diff:'normale';
    this.cars=racers.map((r,slot)=>this.newCar(r,slot));
  }
  newCar(r,slot){
    const k=CARS[r.ci],i=(N-4-(slot>>1)*5+N)%N,p=pts[i],a=ang[i],o=(slot%2?1:-1)*30;
    const C=COEF,st={acc:C.acc[0]+k.a*C.acc[1],grip:C.grip[0]+k.m*C.grip[1],turn:C.turn[0]+k.m*C.turn[1],hp:C.hp[0]+k.r*C.hp[1]};
    const g=this.arena?A.CANCELLI[A.ORDINE[slot%10]]:null;
    return{id:r.id,ci:r.ci,k,hw:k.hw,hl:k.hl,human:!!r.human,nome:r.nome||k.p,x:g?g.x:p[0]-Math.sin(a)*o-Math.cos(a)*6,y:g?g.y:p[1]+Math.cos(a)*o-Math.sin(a)*6,a:g?g.a:this.muso(a),vx:0,vy:0,vf:0,vs:0,idx:i,lap:0,cp:0,done:false,ft:0,st,
      ai:{L:LIVELLI[this.diff],ultWait:1+Math.random()*3,skill:LIVELLI[this.diff].skill[0]+Math.random()*(LIVELLI[this.diff].skill[1]-LIVELLI[this.diff].skill[0]),cattivo:Math.random()<.6,off:(Math.random()*2-1)*28,ph:Math.random()*9,fireCool:2+Math.random()*2,altCool:3+Math.random()*3,via:-1,viaOk:false},
      ...armaCar(r.arma||(r.human?'leggera':TUTTE[Math.random()*TUTTE.length|0])),
      secT:1.5,flat:0,ult:0,car:CARICA[MOSSE[r.ci]]||1,fx:Object.fromEntries(FX.map(k=>[k,0])),towBy:null,spikeT:0,boost:1,slip:false,best:0,lapStart:0,rank:1,hpMax:st.hp,hp:st.hp,heat:0,over:false,fireT:0,muzT:0,flashT:0,dead:false,deadT:0,inv:0,kills:0,morti:0,danni:0,ultimo:null,lamaT:0,coins:0,thr:0,hb:0,off:false,shot:0,driftT:0,turboT:0,turboK:1,drift:false,fintaT:0,controT:0,contro:false,steerV:0,wallT:0,fermoT:0,retroT:0,sc:-1,sterro:false};
  }
  /* c.a è sempre il muso (serve al disegno). Il verso di marcia è lo stesso angolo, o quello opposto in retromarcia:
     guida, armi e mosse usano la marcia, così si spara sempre verso chi sta davanti in gara. */
  marcia(c){return this.retro?c.a+Math.PI:c.a}
  muso(a){return this.retro?a+Math.PI:a}
  /* regolazione dell'arma: solo nell'arena, in gara vale tutto 1 */
  reg(a){return this.arena&&A.ARMI_ARENA[a]||PARI}
  car(id){return this.cars.find(c=>c.id===id)}
  e(o){this.ev.push(o)}
  /* secondi che mancano alla fine dell'arena */
  resta(){return Math.max(0,A.DURATA-this.raceT)}
  classifica(){if(this.arena){[...this.cars].sort((a,b)=>b.kills-a.kills||a.morti-b.morti||b.danni-a.danni).forEach((c,i)=>c.rank=i+1);return}
    [...this.cars].sort((a,b)=>this.prog(b)-this.prog(a)).forEach((c,i)=>c.rank=i+1)}
  /* arrivati i primi tre: classifica definitiva, niente più danni, armi e mosse */
  chiudi(){this.state='fine';this.classifica();this.e({e:'fine'})}
  /* contromano: marcia rivolta contro il senso della pista e nessun movimento in avanti, per un po' di fila.
     Non conta se sei trainato (Il Rimorchio), in rotazione, catturato, folgorato o appena rinato. */
  contromano(c,dt){
    if(this.arena||!c.human||c.done||this.state!=='race'){c.controT=0;c.contro=false;return}
    const d=T.dir(c.idx,c.sc),tx=Math.cos(d),ty=Math.sin(d),F=c.fx;
    const m=this.marcia(c),verso=Math.cos(m)*tx+Math.sin(m)*ty,vel=c.vx*tx+c.vy*ty;
    const scusa=F.traino>0||F.giro>0||F.preso>0||F.scossa>0||c.inv>0;
    c.controT=!scusa&&verso<-.5&&vel<30?Math.min(2,c.controT+dt):Math.max(0,c.controT-2*dt);
    c.contro=c.contro?c.controT>CONTRO[1]:c.controT>CONTRO[0];
  }
  /* o è un bersaglio 'davanti' a c? In gara conta la posizione, nell'arena vanno bene tutti */
  avanti(o,c){return this.arena||this.prog(o)>this.prog(c)}
  prog(c){return c.done?1e9-c.ft:c.lap*N+(c.cp===0&&c.idx>N/2?c.idx-N:c.idx)}

  /* ---------- un passo di simulazione ---------- */
  step(dt,inputs){
    this.ev.length=0;
    if(this.slowT>0){this.slowT-=dt;dt*=.35}
    this.clock+=dt;
    if(this.state==='count'){this.countT-=dt;if(this.countT<=.6){this.state='race';this.e({e:'via'})}}
    else this.raceT+=dt;
    const go=this.state!=='count',cs=this.cars;
    if(this.state!=='fine')this.classifica(); /* a gara finita le posizioni restano bloccate */
    cs.forEach(c=>{if(this.arena){c.boost=1;c.slip=false;return}c.boost=1+.1*((c.rank-1)/Math.max(1,cs.length-1));c.slip=false;const m=this.marcia(c),mx=Math.cos(m),my=Math.sin(m);
      for(const o of cs){if(o===c)continue;const dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy);if(d<130&&d>30&&(dx*mx+dy*my)/d>.92){c.boost+=.05;c.slip=true;break}}});
    for(const c of cs){
      c.flashT-=dt;c.muzT-=dt;if(c.inv>0)c.inv-=dt;
      if(c.dead||!go){c.controT=0;c.contro=false}
      if(c.dead){this.wreck(c,dt);continue}
      if(!go){c.vx=c.vy=c.vf=c.vs=0;c.thr=c.human&&inputs[c.id]?inputs[c.id].thr:0;continue}
      const inp=(c.human&&!c.done)?(inputs[c.id]||NOINPUT):c.human?NOINPUT:this.aiInput(c,dt);
      const use=c.human&&c.done?this.aiInput(c,dt):inp;
      for(const k of FX)if(c.fx[k]>0)c.fx[k]=Math.max(0,c.fx[k]-dt);
      if(!c.fx.traino)c.towBy=null;
      if(c.ult<1){const r=dt/ULT_T*c.car;c.ult=Math.min(1,c.ult+r*(this.arena?REGOLE[0]:1+1.2*(c.rank-1)/Math.max(1,cs.length-1))+(c.drift?r*ULT_DRIFT[0]:0))}
      else if(use.ult&&!c.done)this.mossa(c);
      this.phys(c,use,dt);this.contromano(c,dt);this.gun(c,use.fire,dt);this.secondaria(c,use.fire,dt);
    }
    if(this.state==='race'&&(this.arena?this.raceT>=A.DURATA:cs.filter(c=>c.done).length>=Math.min(PODIO,cs.length)))this.chiudi();
    if(this.arena&&this.state==='race')this.trappole(dt);
    for(const c of cs)if(c.towBy&&!c.dead)this.traina(c,dt);
    this.collide();
    this.updBullets(dt);this.updCoins(dt);this.updProj(dt);this.updHz(dt);
  }

  /* ---------- trappole dell'arena ---------- */
  trappole(dt){
    for(const c of this.cars){c.lamaT-=dt;if(c.dead||c.inv>0||c.fx.ghost>0)continue;
      for(const q of A.TRAPPOLE){if(A.statoTrappola(q,this.raceT)!==2||A.distTrappola(q,c.x,c.y)>12)continue;
        if(q.t==='fuoco'){this.hurt(c,A.DANNO.fuoco*dt,null);if(Math.random()<.1)c.flashT=.04}
        else if(c.lamaT<=0){c.lamaT=.8;c.flashT=.08;c.vx*=.6;c.vy*=.6;this.hurt(c,A.DANNO.lame,null);this.e({e:'spark',x:c.x,y:c.y,n:16})}}}
  }
  /* rinascita: il cancello più lontano dai nemici vivi e da mine, fuoco e trappole accese */
  cancello(c){
    const voto=g=>{let v=1e9;for(const o of this.cars)if(o!==c&&!o.dead)v=Math.min(v,Math.hypot(o.x-g.x,o.y-g.y));
      if(this.hz.some(h=>Math.hypot(h.x-g.x,h.y-g.y)<130))v-=600;return v+Math.random()*60};
    return A.CANCELLI.map(g=>[voto(g),g]).sort((a,b)=>b[0]-a[0])[0][1];
  }

  /* ---------- guida del computer ---------- */
  /* all'imbocco di una scorciatoia decide una volta sola se prenderla; se ci finisce dentro la segue comunque */
  scegliVia(c){
    let v=-1;T.sc.forEach((s,j)=>{if(c.idx<s.a-30||c.idx>s.b)return;v=j});
    if(v<0)c.ai.via=-1,c.ai.viaOk=false;
    else if(!c.ai.viaOk){c.ai.viaOk=true;c.ai.via=Math.random()<c.ai.L.via?v:-1}
    else if(c.sc<0&&c.ai.via>=0&&c.idx>T.sc[c.ai.via].a+20)c.ai.via=-1; /* imbocco mancato: resta sulla strada */
    return c.sc>=0?c.sc:c.ai.via;
  }
  aiFacile(c,dt){
    const via=this.scegliVia(c),A=i=>T.dir(i%N,via),m0=this.marcia(c);
    const spd=Math.hypot(c.vx,c.vy),look=7+Math.floor(spd/42),ti=(c.idx+look)%N,p=T.punto(ti,via),a=A(ti);
    const off=(c.ai.off+Math.sin(this.clock*.4+c.ai.ph)*16)*(via>=0?.4:1);
    const tx=p[0]-Math.sin(a)*off,ty=p[1]+Math.cos(a)*off;
    const da=wrapA(Math.atan2(ty-c.y,tx-c.x)-m0);
    const curv=Math.abs(wrapA(A(c.idx+look+12)-A(c.idx)));
    const want=MAXS*c.ai.skill*c.boost*(1-Math.min(.5,curv*.55));
    let fire=0;
    if(c.ai.fireCool>0)c.ai.fireCool-=dt;else{
      for(const o of this.cars){if(o===c||o.dead)continue;const dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy);if(d<380&&d>20){const ad=Math.abs(wrapA(Math.atan2(dy,dx)-m0));if(ad<.12){fire=1;break}}}
      if(!fire&&Math.random()<.01)c.ai.fireCool=Math.random()*1.5}
    let alt=0;c.ai.altCool-=dt;
    if(c.sec&&c.secT<=0&&c.ai.altCool<=0)for(const o of this.cars){if(o===c||o.dead)continue;const dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy),ad=Math.abs(wrapA(Math.atan2(dy,dx)-m0));
      const ok={pompa:d<150&&ad<.4,mine:d<220&&ad>2.7,chiodi:d<240&&ad>2.7,molotov:d>120&&d<330&&ad<.3,granate:d>150&&d<330&&ad<.3,razzi:d<520&&ad<.25}[c.sec];
      if(ok){alt=1;c.ai.altCool=.6+Math.random()*2;break}}
    let steer=clamp(da*3.2,-1,1);
    if(c.fx.blind>0)steer=clamp(steer+Math.sin(this.clock*5+c.ai.ph)*.9,-1,1);
    if(c.fx.tilt>0)steer=clamp(steer+Math.sin(this.clock*4.1+c.ai.ph)*1,-1,1);
    return{thr:spd<want?1:0,brk:spd>want*1.12?1:0,steer,hb:0,fire:c.pri?fire:alt,ult:this.aiUlt0(c,dt)};
  }
  aiUlt0(c,dt){
    if(c.ult<1||c.dead)return 0;
    c.ai.ultWait-=dt;if(c.ai.ultWait>0)return 0;
    const m=MOSSE[c.ci],vic=r=>this.cars.some(o=>o!==c&&!o.dead&&Math.hypot(o.x-c.x,o.y-c.y)<r);
    const ok={fumo:vic(140),blocco:vic(280),calcio:vic(150),rimorchio:vic(380),corto:vic(240),culurgiones:this.cars.some(o=>o!==c&&!o.dead&&this.avanti(o,c)&&Math.hypot(o.x-c.x,o.y-c.y)<550),seduta:c.hp<c.hpMax*.6,visualizzato:c.hp<c.hpMax*.5}[m];
    if(ok===undefined||ok||c.ai.ultWait<-7){c.ai.ultWait=1+Math.random()*3;return 1}
    return 0;
  }
  /* computer NORMALE e CATTIVO: traiettoria ideale, sorpassi, schivate, armi mirate, speronate */
  aiInput(c,dt){
    const i=this.arena?this.aiArena(c,dt):c.ai.L.linea?this.aiBravo(c,dt):this.aiFacile(c,dt);
    /* piantata contro un muro: un secondo di marcia opposta raddrizzando il muso */
    if(c.retroT>0){c.retroT-=dt;const d=wrapA((this.arena?Math.atan2(T.H/2-c.y,T.W/2-c.x):T.dir(c.idx,c.sc))-this.marcia(c));return{...i,thr:0,brk:1,steer:clamp(-d*2,-1,1)}}
    c.fermoT=this.raceT>3&&!(c.fx.preso>0)&&Math.hypot(c.vx,c.vy)<30?c.fermoT+dt:0;
    if(c.fermoT>1.2){c.fermoT=0;c.retroT=1}
    return i;
  }
  aiBravo(c,dt){
    const L=c.ai.L;
    const via=this.scegliVia(c),A=i=>T.dir(i%N,via),m0=this.marcia(c);
    const spd=Math.hypot(c.vx,c.vy),look=7+Math.floor(spd/42),ti=(c.idx+look)%N,p=T.punto(ti,via),a=A(ti);
    const sx=-Math.sin(a),sy=Math.cos(a),lat=(x,y)=>(x-p[0])*sx+(y-p[1])*sy;
    const sN=wrapA(a-A(c.idx)),sF=wrapA(A(ti+22)-a),lim=via>=0?14:RW-24;
    /* traiettoria: largo prima della curva, dentro all'apice, poi riapre */
    let off=clamp(sN*130-sF*75,-lim,lim)+c.ai.off*.2;
    const fx=Math.cos(m0),fy=Math.sin(m0);
    /* schiva mine, chiodi e fuoco sulla sua strada */
    for(const h of this.hz){if(h.t!=='mina'&&h.t!=='chiodi'&&h.t!=='fuoco')continue;if(h.owner===c.id&&h.t!=='fuoco')continue;
      const dx=h.x-c.x,dy=h.y-c.y,al=dx*fx+dy*fy;if(al<0||al>280)continue;
      const lh=lat(h.x,h.y),w=(h.r||26)+22;if(Math.abs(lh-off)<w)off=clamp(lh+(lh>off?-w:w),-lim,lim)}
    /* sorpasso o speronata */
    let prey=null;
    for(const o of this.cars){if(o===c||o.dead||o.fx.ghost>0)continue;const dx=o.x-c.x,dy=o.y-c.y,al=dx*fx+dy*fy,d=Math.hypot(dx,dy);
      if(L.urto&&(c.ai.cattivo||o.human)&&d<90&&Math.abs(al)<45&&!c.fx.preso){if(!prey||o.human)prey=o;continue}
      if(al>20&&al<150&&d<160){const lo=lat(o.x,o.y);if(Math.abs(lo-off)<38)off=clamp(lo+(lo>0?-50:50),-lim,lim)}}
    if(prey)off=clamp(lat(prey.x,prey.y),-lim,lim);
    const tx=p[0]+sx*off,ty=p[1]+sy*off;
    const da=wrapA(Math.atan2(ty-c.y,tx-c.x)-m0);
    const curv=Math.abs(wrapA(A(c.idx+look+12)-A(c.idx)));
    const want=MAXS*c.ai.skill*c.boost*(1-Math.min(L.cap,curv*L.frenata));
    const {fire,alt}=this.aiArmi(c,dt,Math.abs(wrapA(ang[(c.idx+30)%N]-ang[c.idx]))>.45);
    let steer=clamp(da*3.4,-1,1);
    if(c.fx.blind>0)steer=clamp(steer+Math.sin(this.clock*5+c.ai.ph)*.9,-1,1);
    if(c.fx.tilt>0)steer=clamp(steer+Math.sin(this.clock*4.1+c.ai.ph)*1,-1,1);
    return{thr:spd<want?1:0,brk:spd>want*1.1?1:0,steer,hb:0,fire:c.pri?fire:alt,ult:this.aiUlt(c,dt)};
  }
  /* armi del computer: spara solo a chi vede e con un buon angolo */
  aiArmi(c,dt,curvaAvanti){
    const L=c.ai.L,m0=this.marcia(c);let fire=0,alt=0;
    const mira=(o,t)=>{const px=o.x+(o.vx-c.vx)*t-c.x,py=o.y+(o.vy-c.vy)*t-c.y;return{d:Math.hypot(px,py),ad:Math.abs(wrapA(Math.atan2(py,px)-m0))}};
    /* arena: il colpo a parabola cade abbastanza vicino a dove sarà il bersaglio? */
    const cade=(o,v,t,r)=>Math.hypot(c.x+Math.cos(m0)*(30+v*t)+c.vx*.8*t-o.x-o.vx*t,c.y+Math.sin(m0)*(30+v*t)+c.vy*.8*t-o.y-o.vy*t)<r*(L.linea?.75:1.1);
    const bersagli=this.cars.filter(o=>o!==c&&!o.dead&&o.fx.ghost<=0&&o.inv<=0&&(!this.arena||A.vista(c,o)));
    if(L.armi>1)bersagli.sort((x,y)=>(y.human-x.human)||(x.rank-y.rank)); /* il cattivo punta prima i giocatori e chi è in testa */
    if(c.pri){const MG=MGS[c.pri]||MGS.leggera;
      if(!(L.armi>1&&c.heat>.8))for(const o of bersagli){const d0=Math.hypot(o.x-c.x,o.y-c.y),m=mira(o,d0/MG.speed);if(m.d<MG.speed*MG.life*.9&&m.ad<L.mira*(o.human&&L.armi>1?1.4:1)){fire=1;break}}}
    else if(c.sec&&c.secT<=0){c.ai.altCool-=dt;if(c.ai.altCool<=0){
      for(const o of bersagli){const dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy),ad=Math.abs(wrapA(Math.atan2(dy,dx)-m0));
        const ok={pompa:()=>d<170&&ad<.45,
          mine:()=>ad>2.5&&(d<260||(L.armi>1&&curvaAvanti&&d<420)),
          chiodi:()=>ad>2.5&&(d<280||(L.armi>1&&curvaAvanti&&d<450)),
          molotov:()=>{if(this.arena)return cade(o,420,.55,46*this.reg('molotov').r);const m=mira(o,.55);return m.d>110&&m.d<360&&m.ad<.3},
          granate:()=>{if(this.arena)return cade(o,520,.6,78*this.reg('granate').r);const m=mira(o,.6);return m.d>140&&m.d<390&&m.ad<.3},
          razzi:()=>d<650&&ad<.35}[c.sec];
        if(ok&&ok()){alt=1;c.ai.altCool=L.armi>1?.2+Math.random()*.4:.4+Math.random()*.9;break}}}}
    return{fire,alt};
  }
  /* quanta strada libera c'è in una direzione, da 0 a 1: muro, colonne, trappole, mine e fuoco */
  libero(c,a,len){
    const dx=Math.cos(a),dy=Math.sin(a),furbo=c.ai.L.linea,n=Math.ceil(len/32);
    const tr=A.TRAPPOLE.filter(q=>A.statoTrappola(q,this.raceT)>=(furbo?1:2)),/* non si accorge di tutto quello che c'è a terra: il facile di quattro cose su dieci, il normale di sei, il cattivo di otto */
      hz=this.hz.filter(h=>(h.id*7+c.ci*3)%10<[4,6,8][c.ai.L.armi]).filter(h=>h.t==='fuoco'?h.owner!==c.id:h.t==='mina'||(h.t==='chiodi'&&h.owner!==c.id));
    for(let i=1;i<=n;i++){const d=i/n*len,x=c.x+dx*d,y=c.y+dy*d;
      if(A.oltreArena(x,y)>-26||tr.some(q=>A.distTrappola(q,x,y)<24)||hz.some(h=>Math.hypot(h.x-x,h.y-y)<(h.r||24)+24))return(i-1)/n}
    return 1;
  }
  /* computer nell'arena: sceglie una preda, le va addosso anticipandola e gira attorno agli ostacoli */
  aiArena(c,dt){
    const I=c.ai,L=I.L,m0=this.marcia(c),v=Math.hypot(c.vx,c.vy),D=o=>Math.hypot(o.x-c.x,o.y-c.y),ok=o=>o&&o!==c&&!o.dead&&o.fx.ghost<=0;
    let o=this.car(I.preda);I.predaT=(I.predaT||0)-dt;
    if(!ok(o)||I.predaT<=0){I.predaT=L.linea?.5:1.2;
      const voto=q=>D(q)-(q===o?120:0)+(q.inv>0?250:0)+(L.linea?140*this.cars.filter(z=>z!==c&&z.ai.preda===q.id&&!z.human).length-200*(1-q.hp/q.hpMax)-(A.vista(c,q)?150:0)-(L.urto&&q.rank===1?120:0):0);
      o=this.cars.filter(ok).sort((a,b)=>voto(a)-voto(b))[0];I.preda=o?o.id:null}
    let dir=m0;
    if(o){const d=D(o),k=L.linea?Math.min(.8,d/900):0;dir=Math.atan2(o.y+o.vy*k-c.y,o.x+o.vx*k-c.x);
      /* preda vicina ma di lato: inutile girarle in tondo, si allarga e poi rientra */
      I.largo=(I.largo||0)-dt;const posa=c.sec==='mine'||c.sec==='chiodi';
      if(I.largo>0)dir=m0;else if(posa&&L.linea&&d<230&&d>90&&A.vista(c,o)&&Math.abs(wrapA(dir-m0))<1.2){dir+=wrapA(dir-m0)<0?.5:-.5} /* con mine e chiodi gli taglia la strada, per averlo dietro */
      else if(d<200&&Math.abs(wrapA(dir-m0))>1.2)I.largo=.5+Math.random()*.7}
    const len=120+v*.6,base=wrapA(dir-m0);let sc=0,costo=1e9;
    for(const k of[0,.25,-.25,.55,-.55,.9,-.9,1.4,-1.4,2,-2]){const a=wrapA(base+k),q=Math.abs(k)+4*(1-this.libero(c,m0+a,len))+Math.abs(a)*.2;if(q<costo){costo=q;sc=a}}
    const avanti=this.libero(c,m0,len);let steer=clamp(sc*3.2,-1,1);
    if(c.fx.blind>0)steer=clamp(steer+Math.sin(this.clock*5+I.ph)*.9,-1,1);
    if(c.fx.tilt>0)steer=clamp(steer+Math.sin(this.clock*4.1+I.ph)*1,-1,1);
    const piano=(avanti<.5&&v>190)||(Math.abs(sc)>1.1&&v>240)||v>MAXS*I.skill,a=this.aiArmi(c,dt,false);
    return{thr:piano?0:1,brk:avanti<.4&&v>220?1:0,steer,hb:0,fire:c.pri?a.fire:a.alt,ult:this.aiUlt(c,dt)};
  }
  /* quando usare la mossa finale */
  aiUlt(c,dt){
    if(!c.ai.L.ult)return this.aiUlt0(c,dt);
    if(c.ult<1||c.dead)return 0;
    c.ai.ultWait-=dt;if(c.ai.ultWait>0)return 0;
    const m=MOSSE[c.ci],D=o=>Math.hypot(o.x-c.x,o.y-c.y),altri=this.cars.filter(o=>o!==c&&!o.dead&&o.fx.ghost<=0);
    const vicini=r=>altri.filter(o=>D(o)<r).length,davanti=r=>altri.filter(o=>this.avanti(o,c)&&D(o)<r).length,dietro=r=>altri.filter(o=>(this.arena||this.prog(o)<this.prog(c))&&D(o)<r).length;
    const minaccia=this.proj.some(p=>p.owner!==c.id&&(p.tg===c.id||(p.t==='razzo'&&Math.hypot(p.x-c.x,p.y-c.y)<260)));
    const ok={fumo:dietro(280)>=1||vicini(180)>=2,blocco:vicini(380)>=2||davanti(320)>=1,sfera:davanti(520)>=1,pestone:davanti(700)>=1,
      calcio:vicini(150)>=2||(vicini(130)>=1&&c.ai.ultWait<-4),seduta:c.hp<c.hpMax*.5||c.flat>0,rimorchio:davanti(420)>=1,
      vaccino:davanti(900)>=2,visualizzato:minaccia||c.hp<c.hpMax*.4,virus:davanti(800)>=2||(davanti(600)>=1&&c.ai.ultWait<-6),corto:vicini(300)>=2||(vicini(290)>=1&&c.ai.ultWait<-6),culurgiones:altri.filter(o=>this.avanti(o,c)&&D(o)>130&&D(o)<540).length>=1&&davanti(120)===0}[m];
    if(ok||c.ai.ultWait<-14){c.ai.ultWait=.5+Math.random()*1.5;return 1}
    return 0;
  }

  /* ---------- fisica ---------- */
  phys(c,inp,dt){
    const m=this.marcia(c),fx=Math.cos(m),fy=Math.sin(m); /* vf: velocità nel verso di marcia */
    let vf=c.vx*fx+c.vy*fy,vs=-c.vx*fy+c.vy*fx;
    const n=T.nearest(c.x,c.y,c.idx);c.idx=n.i;c.sc=n.sc;const off=n.off,sterro=c.sterro=n.sterro;
    if(c.fx.preso>0){c.vx=c.vy=c.vf=c.vs=0;c.thr=c.hb=0;c.off=off;return}
    let steer=clamp(inp.steer||0,-1,1);
    if(c.wallT>0)c.wallT-=dt;
    if(c.human&&!c.done){ /* sterzo progressivo: un colpetto di tasto diventa una correzione piccola */
      let s=c.steerV;if(steer*s<0)s=0;
      const r=(Math.abs(steer)>Math.abs(s)?12.5:20)*dt;s+=clamp(steer-s,-r,r);c.steerV=s;steer=s}
    if(inp.auto&&inp.thr&&!inp.brk&&!this.arena){ /* acceleratore automatico: frena da solo prima delle curve strette */
      const v=Math.hypot(c.vx,c.vy),look=7+Math.floor(v/42),curv=Math.abs(wrapA(T.dir((c.idx+look+12)%N,c.sc)-T.dir(c.idx,c.sc)));
      const k=Math.max(0,curv-K_AUTO[0]);if(k>0&&v>MAXS*c.boost*(1-Math.min(K_AUTO[2],k*K_AUTO[1])))inp={...inp,thr:0}}
    if(c.fx.tilt>0&&c.human)steer=-steer;
    if(this.retro&&c.human&&!c.done)steer=-steer; /* come in ogni retromarcia, lo sterzo risponde al contrario */
    if(c.fx.ganasce>0)steer=clamp(steer+Math.sin(this.clock*11)*.5,-1,1);
    if(c.fx.vacc>0)steer=clamp(steer+Math.sin(this.clock*2.3+c.ci)*.55,-1,1);
    if(c.flat>0){c.flat-=dt;steer=clamp(steer+Math.sin(this.clock*17)*.45,-1,1)}
    if(c.spikeT>0)c.spikeT-=dt;
    const fxm=(c.fx.blind>0?.7:1)*(c.fx.tilt>0&&!c.human?.7:1)*(c.fx.ganasce>0?.55:1)*(c.fx.piatto>0?.55:1)*(c.fx.vacc>0?.75:1)*(c.fx.cura>0?1.06:1)*(c.fx.traino>0?.4:1)*(c.fx.scossa>0?.45:1)*(c.fx.unto>0?CULURGIONI[5]:1);
    /* derapata: tenerla a lungo carica il mini-turbo, che parte quando si lascia */
    const drifting=!!inp.hb&&!off&&Math.abs(vs)>DRIFT[0]&&vf>DRIFT[1];
    const finta=!c.human&&!off&&!inp.hb&&Math.abs(steer)>FINTA[0]&&vf>FINTA[1];
    c.drift=drifting||finta;
    if(drifting)c.driftT+=dt;
    else if(!inp.hb||off){
      const lvl=off?0:c.driftT>DRIFT[3]?2:c.driftT>DRIFT[2]?1:0;
      if(lvl){const t=TURBO[lvl];c.turboK=t[0];c.turboT=t[1];vf+=t[2];this.ultBonus(c,lvl);this.e({e:'turbo',id:c.id,lvl,x:c.x-fx*22,y:c.y-fy*22,a:m})}
      c.driftT=0}
    if(finta)c.fintaT+=dt;else if(c.fintaT){this.ultBonus(c,c.fintaT>DRIFT[3]?2:c.fintaT>DRIFT[2]?1:0);c.fintaT=0}
    if(c.turboT>0)c.turboT-=dt;
    const tb=c.turboT>0?c.turboK:1;
    const max=MAXS*(this.retro?RETRO[0]:1)*(off?.55:sterro?STERRATO:1)*c.boost*(c.flat>0?.8:1)*fxm*tb;
    if(inp.thr&&vf<max)vf+=c.st.acc*tb*dt*(1-.35*Math.max(0,vf)/max);
    if(inp.brk)vf-=(vf>0?640:c.st.acc*.7)*dt;
    vf-=vf*(off?1.5:.22)*dt;
    if(vf>max)vf+=(max-vf)*Math.min(1,3*dt);
    if(vf<-150)vf=-150;
    const sf=clamp(vf/130,-1,1);
    c.a+=steer*c.st.turn*sf*dt*(1-(c.human?.38:.28)*Math.min(1,Math.abs(vf)/MAXS))*(drifting?1.25:1);
    const grip=(inp.hb?1.3:(off?4.5:(c.st.grip-3.2*Math.abs(vf)/MAXS)*T.grip*(sterro?.8:1)))*(this.retro?RETRO[1]:1)*(c.flat>0?.35:1)*(c.fx.unto>0&&!inp.hb?CULURGIONI[4]:1);
    if(inp.hb)vf-=vf*(drifting?.45:.7)*dt;
    vs*=Math.exp(-grip*dt);
    c.vx=fx*vf-fy*vs;c.vy=fy*vf+fx*vs;
    c.x+=c.vx*dt;c.y+=c.vy*dt;c.vf=vf;c.vs=vs;c.off=off;c.thr=inp.thr?1:0;c.hb=inp.hb?1:0;
    if(n.d>n.wall){const nx=(c.x-n.px)/n.d,ny=(c.y-n.py)/n.d;c.x=n.px+nx*n.wall;c.y=n.py+ny*n.wall;this.urta(c,nx,ny)}
    if(this.arena){for(const[nx,ny]of A.contatti(c))this.urta(c,nx,ny);return}
        const q=[N/4|0,N/2|0,3*N/4|0];
    if(c.cp<3&&c.idx>=q[c.cp]&&c.idx<q[c.cp]+30)c.cp++;
    if(c.cp===3&&c.idx<30&&this.state==='race'){c.cp=0;c.lap++;const lt=this.raceT-c.lapStart;c.lapStart=this.raceT;if(!c.best||lt<c.best)c.best=lt;
      if(c.lap<this.laps)this.e({e:'lap',id:c.id,lap:c.lap});
      if(c.lap>=this.laps&&!c.done){c.done=true;c.ft=this.raceT;this.e({e:'finish',id:c.id,rank:c.rank})}}
  }
  /* rimbalzo contro un ostacolo fisso; nx,ny punta verso l'ostacolo */
  urta(c,nx,ny){
    const vn=c.vx*nx+c.vy*ny;
    if(vn>0){
      /* la parte verso il muro rimbalza; quella lungo il muro perde poco (attrito proporzionale all'urto) */
      const sp=Math.hypot(c.vx,c.vy),tx=c.vx-vn*nx,ty=c.vy-vn*ny,tl=Math.hypot(tx,ty),kt=tl>0?Math.max(0,1-.37*vn/tl):0;
      c.vx=tx*kt-.48*vn*nx;c.vy=ty*kt-.48*vn*ny;
      /* di striscio (sotto i 30°) il muso si raddrizza lungo la parete */
      if(vn<.5*sp&&tl>80){const d=wrapA(Math.atan2(ty,tx)-this.marcia(c));if(Math.abs(d)<Math.PI/2)c.a+=d*.3}
      if(vn>60){this.e({e:'spark',x:c.x+nx*14,y:c.y+ny*14,n:8+vn/20|0,a:Math.atan2(-ny,-nx)});
        const forte=vn>140; /* strisciare: scossa piccola e non più di una ogni 0,25 s; frontale: scossa forte */
        if(forte||c.wallT<=0){this.e({e:'shake',id:c.id,k:forte?vn/30:Math.min(2,vn/40)});c.wallT=.25}
        if(forte)this.hurt(c,(vn-140)/18,null)}}
  }
  ultBonus(c,lvl){if(lvl&&this.state==='race')c.ult=Math.min(1,c.ult+ULT_DRIFT[lvl]*c.car)}
  /* collisioni tra auto: rettangoli orientati come la carrozzeria (separating axis test) */
  collide(){
    const cs=this.cars;
    for(let it=0;it<6;it++)for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){
      const A=cs[i],B=cs[j];if(A.dead||B.dead||A.fx.ghost>0||B.fx.ghost>0||A.towBy===B.id||B.towBy===A.id)continue;
      const dx=B.x-A.x,dy=B.y-A.y;if(dx*dx+dy*dy>(A.hl+B.hl)**2)continue;
      const ax=[Math.cos(A.a),Math.sin(A.a)],bx=[Math.cos(B.a),Math.sin(B.a)];
      const assi=[ax,[-ax[1],ax[0]],bx,[-bx[1],bx[0]]];
      let best=1e9,nx=0,ny=0,ok=true;
      for(const[ux,uy]of assi){
        const ra=A.hl*Math.abs(ax[0]*ux+ax[1]*uy)+A.hw*Math.abs(-ax[1]*ux+ax[0]*uy);
        const rb=B.hl*Math.abs(bx[0]*ux+bx[1]*uy)+B.hw*Math.abs(-bx[1]*ux+bx[0]*uy);
        const dist=dx*ux+dy*uy,ov=ra+rb-Math.abs(dist);
        if(ov<=0){ok=false;break}
        if(ov<best){best=ov;const sg=dist<0?-1:1;nx=ux*sg;ny=uy*sg}
      }
      if(!ok)continue;
      const push=best/2+.05;A.x-=nx*push;A.y-=ny*push;B.x+=nx*push;B.y+=ny*push;
      const rv=(B.vx-A.vx)*nx+(B.vy-A.vy)*ny;
      if(rv<0&&it===0){const imp=-1.35*rv/2;A.vx-=imp*nx;A.vy-=imp*ny;B.vx+=imp*nx;B.vy+=imp*ny;
        /* un colpo di lato fa girare un po' l'auto */
        const yaw=(o,sg)=>{const mo=this.marcia(o),f=[Math.cos(mo),Math.sin(mo)],cr=(f[0]*ny-f[1]*nx)*sg;o.a+=cr*Math.min(.12,-rv/2600)};
        yaw(A,-1);yaw(B,1);
        if(-rv>50){const x=(A.x+B.x)/2,y=(A.y+B.y)/2;this.e({e:'spark',x,y,n:6+(-rv/25|0),a:Math.atan2(nx,-ny)});this.e({e:'spark',x,y,n:4,a:Math.atan2(-nx,ny)});
          this.e({e:'shake',id:A.id,k:-rv/30});this.e({e:'shake',id:B.id,k:-rv/30});
          if(-rv>160){this.hurt(A,(-rv-160)/22,B);this.hurt(B,(-rv-160)/22,A)}}}
    }
  }
  /* ---------- armi ---------- */
  gun(c,fire,dt){
    const MG=MGS[c.pri]||MGS.leggera,K=this.reg(c.pri);
    c.heat=Math.max(0,c.heat-COOL*dt);if(c.over&&c.heat<.35)c.over=false;
    c.fireT-=dt;
    if(!c.pri||!fire||c.over||c.fireT>0||this.state!=='race')return;
    if(this.arena)c.inv=0; /* chi spara rinuncia alla protezione della rinascita */
    c.fireT=MG.rate;c.heat+=MG.heat*K.heat;if(c.heat>=1){c.heat=1;c.over=true}
    const spread=(Math.random()-.5)*(c.human?.05:.09),m=this.marcia(c),a=m+spread,side=(c.shot=(c.shot||0)+1)%2?7:-7;
    const fx=Math.cos(m),fy=Math.sin(m);
    this.bullets.push({id:this.uid++,owner:c.id,t:0,dmg:MG.dmg*K.dmg,life:MG.life,scl:MG.scl,x:c.x+fx*34-fy*side,y:c.y+fy*34+fx*side,vx:Math.cos(a)*MG.speed+c.vx,vy:Math.sin(a)*MG.speed+c.vy});
    c.muzT=.04;this.e({e:'shell',x:c.x-fy*12,y:c.y+fx*12,a:Math.atan2(fx,-fy)});
  }
  updBullets(dt){
    for(const b of this.bullets){b.t+=dt;
      const ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
      let hit=null;
      for(const c of this.cars){if(c.id===b.owner||c.dead||c.inv>0||c.fx.ghost>0)continue;
        const dx=b.x-ox,dy=b.y-oy,L=dx*dx+dy*dy;let t=((c.x-ox)*dx+(c.y-oy)*dy)/(L||1);t=clamp(t,0,1);
        if(Math.hypot(ox+dx*t-c.x,oy+dy*t-c.y)<18){hit=c;break}}
      if(hit){b.dead=true;this.e({e:'spark',x:b.x,y:b.y,n:5,a:Math.atan2(-b.vy,-b.vx)});hit.flashT=.05;this.hurt(hit,b.dmg,this.car(b.owner));continue}
      if(b.t>b.life)b.dead=true;
      else if(this.arena&&A.oltreArena(b.x,b.y)>0){b.dead=true;this.e({e:'spark',x:b.x,y:b.y,n:3,a:Math.atan2(-b.vy,-b.vx)})}
    }
    this.bullets=this.bullets.filter(b=>!b.dead);
  }
  hurt(c,dmg,by){
    if(c.dead||c.inv>0||c.fx.ghost>0||this.state!=='race')return;
    if(c.fx.cura>0)dmg*=.5;
    if(by&&by!==c)by.ult=Math.min(1,by.ult+dmg/400*by.car);c.ult=Math.min(1,c.ult+dmg/600*c.car);
    if(by&&by!==c){by.danni+=Math.min(dmg,c.hp);c.ultimo={id:by.id,t:this.raceT}}
    c.hp-=dmg;if(dmg>3)this.e({e:'shake',id:c.id,k:dmg/3});
    this.e({e:'hit',id:c.id,d:dmg,by:by&&by!==c?by.id:null});
    if(c.hp<=0)this.boom(c,by);
  }
  boom(c,by){
    /* arena: finito da trappola, muro o arma propria, il punto va all'ultimo che l'ha colpito da poco */
    if(this.arena&&(!by||by===c)&&c.ultimo&&this.raceT-c.ultimo.t<REGOLE[1])by=this.car(c.ultimo.id);
    c.ultimo=null;c.morti++;c.hp=0;c.dead=true;c.deadT=2.6;c.vx*=.5;c.vy*=.5;
    if(by&&by!==c)by.kills++;
    this.e({e:'boom',x:c.x,y:c.y,k:1,col:c.k.v.body,v:c.id,by:by?by.id:null});
    if(!this.arena&&(c.human||(by&&by.human)))this.slowT=.35; /* nell'arena no: allungherebbe i 3 minuti */
    const n=5+Math.floor(Math.random()*4);
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=60+Math.random()*160;
      this.coins.push({id:this.uid++,x:c.x,y:c.y,vx:Math.cos(a)*v+c.vx*.3,vy:Math.sin(a)*v+c.vy*.3,t:0,wait:.35})}
  }
  blast(x,y,r,dmg,owner,k){
    this.e({e:'boom',x,y,k});
    for(const c of this.cars){if(c.dead)continue;const dx=c.x-x,dy=c.y-y,d=Math.hypot(dx,dy);if(d<r){const f=1-d/r;c.vx+=dx/(d||1)*280*f;c.vy+=dy/(d||1)*280*f;c.flashT=.08;this.hurt(c,dmg*(.5+.5*f),owner)}}
  }
  secondaria(c,alt,dt){
    if(c.secT>0)c.secT-=dt;
    if(!alt||!c.sec||c.secT>0||this.state!=='race')return;
    if(this.arena)c.inv=0;
    const K=this.reg(c.sec);c.secT=CD[c.sec]*K.cd;
    const m=this.marcia(c),fx=Math.cos(m),fy=Math.sin(m);
    if(c.sec==='pompa'){for(let i=0;i<7;i++){const a=m+(i-3)*.09+(Math.random()-.5)*.05,v=780+Math.random()*120;
        this.bullets.push({id:this.uid++,owner:c.id,t:0,dmg:5*K.dmg,life:.24,scl:.8,x:c.x+fx*34,y:c.y+fy*34,vx:Math.cos(a)*v+c.vx,vy:Math.sin(a)*v+c.vy})}
      c.muzT=.09;this.e({e:'blast',x:c.x+fx*38,y:c.y+fy*38,a:m,id:c.id})}
    else if(c.sec==='mine'){const mine=this.hz.filter(h=>h.t==='mina'&&h.owner===c.id);if(mine.length>=3)mine[0].dead=true;
      this.hz.push({id:this.uid++,t:'mina',x:c.x-fx*40,y:c.y-fy*40,a:0,owner:c.id,arm:.6,life:30});this.e({e:'posa',t:'mina',x:c.x,y:c.y})}
    else if(c.sec==='chiodi'){this.hz.push({id:this.uid++,t:'chiodi',x:c.x-fx*42,y:c.y-fy*42,a:m,owner:c.id,arm:1.2,life:12,...(this.arena?{r:34*K.r}:{})});this.e({e:'posa',t:'chiodi',x:c.x,y:c.y})}
    else if(c.sec==='molotov'||c.sec==='granate'){const v=c.sec==='molotov'?420:520;
      this.proj.push({id:this.uid++,t:c.sec,x:c.x+fx*30,y:c.y+fy*30,vx:fx*v+c.vx*.8,vy:fy*v+c.vy*.8,t0:0,dur:c.sec==='molotov'?.55:.6,owner:c.id,h:0});this.e({e:'lancio',t:c.sec,x:c.x,y:c.y})}
    else if(c.sec==='razzi'){const p={id:this.uid++,t:'razzo',x:c.x+fx*36,y:c.y+fy*36,a:m,v:Math.max(500,Math.hypot(c.vx,c.vy)+250),t0:0,owner:c.id};this.proj.push(p);this.e({e:'launch',x:p.x,y:p.y,id:c.id})}
  }
  updProj(dt){
    for(const p of this.proj){p.t0+=dt;
      if(p.t==='sfera'||p.t==='siringa'){
        const t=this.car(p.tg);if(!t||t.dead||t.fx.ghost>0||p.t0>3){p.dead=true;continue}
        p.a+=clamp(wrapA(Math.atan2(t.y-p.y,t.x-p.x)-p.a),-6*dt,6*dt);p.v=Math.min(p.t==='sfera'?1250:1100,p.v+900*dt);
        p.x+=Math.cos(p.a)*p.v*dt;p.y+=Math.sin(p.a)*p.v*dt;
        if(Math.hypot(t.x-p.x,t.y-p.y)<24){p.dead=true;
          if(p.t==='sfera'){if(this.malus(t,'preso',3)){t.vx=t.vy=0;this.e({e:'preso',id:t.id,x:t.x,y:t.y})}}
          else if(this.malus(t,'vacc',3.5)){this.hurt(t,6,this.car(p.owner));this.e({e:'punto',id:t.id,x:t.x,y:t.y})}}
        continue}
      if(p.t==='culurgione'){ /* vola dritto, curva un po' verso l'auto più vicina che ha davanti */
        let t=this.car(p.tg);if(!t||t.dead||t.fx.ghost>0){t=null;let bd=600;for(const o of this.cars){if(o.id===p.owner||o.dead||o.fx.ghost>0)continue;const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy);if(d<bd&&Math.abs(wrapA(Math.atan2(dy,dx)-p.a))<.6){bd=d;t=o}}p.tg=t?t.id:null}
        if(t)p.a+=clamp(wrapA(Math.atan2(t.y-p.y,t.x-p.x)-p.a),-3.2*dt,3.2*dt);
        p.x+=Math.cos(p.a)*p.v*dt;p.y+=Math.sin(p.a)*p.v*dt;
        if(p.t0>1.5||T.oltre(p.x,p.y)>10){p.dead=true;this.e({e:'splat',x:p.x,y:p.y});continue}
        for(const o of this.cars){if(o.id===p.owner||o.dead||o.inv>0||o.fx.ghost>0)continue;if(Math.hypot(o.x-p.x,o.y-p.y)<24){p.dead=true;
          if(this.malus(o,'unto',CULURGIONI[3])){this.hurt(o,CULURGIONI[6],this.car(p.owner));o.vx*=.85;o.vy*=.85;this.e({e:'impiattato',id:o.id,x:o.x,y:o.y})}else this.e({e:'splat',x:p.x,y:p.y});break}}
        continue}
      if(p.t==='razzo'){
        let best=null,bd=1e9;for(const c of this.cars){if(c.id===p.owner||c.dead||c.fx.ghost>0)continue;const dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy),ad=Math.abs(wrapA(Math.atan2(dy,dx)-p.a));if(ad<.7&&d<bd){bd=d;best=c}}
        if(best)p.a+=clamp(wrapA(Math.atan2(best.y-p.y,best.x-p.x)-p.a),-1.6*dt,1.6*dt);
        p.v=Math.min(1050,p.v+700*dt);p.x+=Math.cos(p.a)*p.v*dt;p.y+=Math.sin(p.a)*p.v*dt;
        let hit=p.t0>1.6;for(const c of this.cars){if(c.id===p.owner||c.dead||c.inv>0||c.fx.ghost>0)continue;if(Math.hypot(c.x-p.x,c.y-p.y)<22){hit=true;break}}
        if(!hit&&T.oltre(p.x,p.y)>10)hit=true;
        if(hit){p.dead=true;{const K=this.reg('razzi');this.blast(p.x,p.y,62*K.r,60*K.dmg,this.car(p.owner),1)}}
        continue;
      }
      p.x+=p.vx*dt;p.y+=p.vy*dt;const u=p.t0/p.dur;p.h=Math.sin(Math.PI*Math.min(1,u));
      if(u>=1){p.dead=true;
        const K=this.reg(p.t);if(p.t==='granate')this.blast(p.x,p.y,78*K.r,42*K.dmg,this.car(p.owner),.85*K.r);
        else{this.e({e:'molotov',x:p.x,y:p.y});this.hz.push({id:this.uid++,t:'fuoco',x:p.x,y:p.y,a:0,r:46*K.r,owner:p.owner,life:4.5,arm:0})}}
    }
    this.proj=this.proj.filter(p=>!p.dead);
  }
  updHz(dt){
    for(const h of this.hz){if(h.dead)continue;h.life-=dt;h.arm-=dt;
      if(h.life<=0){h.dead=true;continue}
      if(h.t==='nube'){const o=this.car(h.owner);if(o&&!o.dead&&h.life>1.5){const mo=this.marcia(o),bx=o.x-Math.cos(mo)*NUBE[1],by=o.y-Math.sin(mo)*NUBE[1];h.x+=(bx-h.x)*Math.min(1,3*dt);h.y+=(by-h.y)*Math.min(1,3*dt)}
        for(const c of this.cars)if(c.id!==h.owner&&!c.dead&&Math.hypot(c.x-h.x,c.y-h.y)<h.r)this.malus(c,'blind',.8);continue}
      if(h.t==='scarpa'){const t=this.car(h.tg);if(t&&h.arm>0){h.x=t.x;h.y=t.y}
        if(h.arm<=0&&!h.hit){h.hit=1;this.e({e:'pestone',x:h.x,y:h.y});
          for(const c of this.cars)if(c.id!==h.owner&&!c.dead&&Math.hypot(c.x-h.x,c.y-h.y)<56&&this.malus(c,'piatto',4.5)){this.hurt(c,15,this.car(h.owner));c.vx*=.2;c.vy*=.2}}
        continue}
      if(h.t==='mina'){const K=this.reg('mine');if(h.arm<=0)for(const c of this.cars){if(c.dead||c.fx.ghost>0)continue;if(Math.hypot(c.x-h.x,c.y-h.y)<26*K.r){h.dead=true;this.blast(h.x,h.y,70*K.r,45*K.dmg,this.car(h.owner),.9*K.r);break}}}
      else if(h.t==='chiodi'){const ex=-Math.sin(h.a),ey=Math.cos(h.a);
        for(const c of this.cars){if(c.dead||c.spikeT>0||c.fx.ghost>0||(c.id===h.owner&&h.arm>0))continue;const dx=c.x-h.x,dy=c.y-h.y,along=dx*ex+dy*ey,perp=dx*Math.cos(h.a)+dy*Math.sin(h.a);
          if(Math.abs(along)<(h.r||34)&&Math.abs(perp)<16){c.spikeT=1.2;c.flat=2.6;this.hurt(c,8*this.reg('chiodi').dmg,this.car(h.owner));this.e({e:'spark',x:c.x,y:c.y,n:10});this.e({e:'flat',id:c.id})}}}
      else if(h.t==='fuoco'){for(const c of this.cars){if(c.dead||c.id===h.owner)continue;if(Math.hypot(c.x-h.x,c.y-h.y)<h.r){this.hurt(c,20*this.reg('molotov').dmg*dt,this.car(h.owner));if(Math.random()<.1)c.flashT=.04}}}
    }
    this.hz=this.hz.filter(h=>!h.dead);
  }
  /* ---------- mosse finali ---------- */
  malus(t,k,dur){if(t.dead||t.inv>0||t.fx.immune>0||t.fx.ghost>0)return false;t.fx[k]=Math.max(t.fx[k],dur);return true}
  bersagli(c,n){
    if(this.arena){ /* i più vicini, prima quelli davanti al muso */
      const voto=o=>{const dx=o.x-c.x,dy=o.y-c.y;return Math.hypot(dx,dy)+(Math.abs(wrapA(Math.atan2(dy,dx)-c.a))>.8?350:0)};
      return this.cars.filter(o=>o!==c&&!o.dead&&o.fx.ghost<=0&&Math.hypot(o.x-c.x,o.y-c.y)<900).sort((a,b)=>voto(a)-voto(b)).slice(0,Math.min(n,4))}
    const vivi=this.cars.filter(o=>o!==c&&!o.dead&&o.fx.ghost<=0),me=this.prog(c);
    let a=vivi.filter(o=>this.prog(o)>me).sort((x,y)=>this.prog(x)-this.prog(y));
    if(!a.length)a=vivi.sort((x,y)=>this.prog(y)-this.prog(x));
    return a.slice(0,n);
  }
  mossa(c){
    if(c.dead||this.state!=='race')return;
    if(this.arena)c.inv=0;
    const m=MOSSE[c.ci];c.ult=0;
    this.e({e:'mossa',id:c.id,m,x:c.x,y:c.y});
    const vicini=r=>this.cars.filter(o=>o!==c&&!o.dead&&Math.hypot(o.x-c.x,o.y-c.y)<r);
    const sparo=(t,tipo,v)=>this.proj.push({id:this.uid++,t:tipo,tg:t.id,x:c.x,y:c.y,a:Math.atan2(t.y-c.y,t.x-c.x),v,t0:0,owner:c.id});
    if(m==='fumo')this.hz.push({id:this.uid++,t:'nube',x:c.x,y:c.y,r:NUBE[0],owner:c.id,life:NUBE[2],arm:0});
    else if(m==='blocco')vicini(400).forEach(o=>{if(this.malus(o,'ganasce',5))this.e({e:'ganasce',id:o.id})});
    else if(m==='sfera'){const t=this.bersagli(c,1)[0];if(t)sparo(t,'sfera',650)}
    else if(m==='pestone')this.bersagli(c,3).forEach((t,i)=>this.hz.push({id:this.uid++,t:'scarpa',tg:t.id,x:t.x,y:t.y,owner:c.id,arm:.9+i*.25,life:2+i*.25}));
    else if(m==='calcio'){c.fx.giro=.7;
      vicini(210).forEach(o=>{const dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy)||1,f=1-d/210*.5;o.vx=o.vx*.3+dx/d*760*f;o.vy=o.vy*.3+dy/d*760*f;o.a+=(Math.random()<.5?-1:1)*(1.6+Math.random());o.flashT=.1;this.hurt(o,22,c);this.e({e:'shake',id:o.id,k:8})})}
    else if(m==='seduta'){c.hp=c.hpMax;c.fx.cura=4;c.flat=0;for(const k of['ganasce','piatto','vacc','tilt','blind','traino','unto'])c.fx[k]=0}
    else if(m==='rimorchio'){const dist=o=>Math.hypot(o.x-c.x,o.y-c.y),vv=vicini(600).filter(o=>o.fx.ghost<=0).sort((a,b)=>dist(a)-dist(b));
      const t=vv.find(o=>this.avanti(o,c))||vv[0];if(t&&this.malus(t,'traino',7))t.towBy=c.id}
    else if(m==='vaccino'){c.fx.immune=5;for(const k of['ganasce','piatto','vacc','tilt','blind','traino','unto'])c.fx[k]=0;this.bersagli(c,9).forEach(t=>sparo(t,'siringa',600))}
    else if(m==='visualizzato'){c.fx.ghost=4}
    else if(m==='corto'){const pts=[[c.x,c.y]],ids=[];let da=c;const presi=new Set([c.id]);
      for(let k=0;k<4;k++){const t=this.cars.filter(o=>!presi.has(o.id)&&!o.dead&&o.fx.ghost<=0&&Math.hypot(o.x-da.x,o.y-da.y)<(k?SCOSSA[1]:SCOSSA[0])).sort((a,b)=>Math.hypot(a.x-da.x,a.y-da.y)-Math.hypot(b.x-da.x,b.y-da.y))[0];
        if(!t)break;presi.add(t.id);pts.push([t.x,t.y]);
        if(this.malus(t,'scossa',SCOSSA[2])){t.vx*=.45;t.vy*=.45;this.hurt(t,SCOSSA[3],c);ids.push(t.id)}da=t}
      this.e({e:'corto',pts,ids})}
    else if(m==='culurgiones'){const [n,ap,v]=CULURGIONI,ma=this.marcia(c),mx=Math.cos(ma),my=Math.sin(ma),sp=Math.max(0,c.vx*mx+c.vy*my);
      for(let k=0;k<n;k++){const a=ma+(k-(n-1)/2)*ap;this.proj.push({id:this.uid++,t:'culurgione',tg:null,x:c.x+mx*30,y:c.y+my*30,a,v:v+sp,t0:0,owner:c.id})}}
    else if(m==='virus')this.bersagli(c,5).forEach(t=>{if(this.malus(t,'tilt',4))this.e({e:'tilt',id:t.id})});
  }
  traina(c,dt){
    const o=this.car(c.towBy);
    if(!o||o.dead||o.fx.ghost>0){c.fx.traino=0;c.towBy=null;return}
    const dx=o.x-c.x,dy=o.y-c.y,d=Math.hypot(dx,dy),davanti=this.avanti(c,o);
    if(d>110&&davanti){const nx=dx/d,ny=dy/d,vr=(c.vx-o.vx)*nx+(c.vy-o.vy)*ny;if(vr<0){c.vx-=vr*nx;c.vy-=vr*ny}c.vx+=nx*(d-110)*8*dt;c.vy+=ny*(d-110)*8*dt}
  }
  wreck(c,dt){
    const f=Math.exp(-2.2*dt);c.vx*=f;c.vy*=f;c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=dt*.6*Math.hypot(c.vx,c.vy)/200;
    if(this.arena)A.contatti(c);
    c.deadT-=dt;
    if(c.deadT<=0){if(this.arena){const g=this.cancello(c);c.x=g.x;c.y=g.y;c.a=g.a;c.ai.preda=null}
      else{const i=(T.nearest(c.x,c.y,c.idx).i+N-2)%N;c.idx=i;c.sc=-1;c.x=pts[i][0];c.y=pts[i][1];c.a=this.muso(ang[i])}
      c.vx=c.vy=0;c.dead=false;c.hp=c.hpMax;c.heat=0;c.over=false;c.inv=2;c.flat=0;c.driftT=c.turboT=c.steerV=0;for(const k of FX)c.fx[k]=0;c.towBy=null;this.e({e:'respawn',id:c.id})}
  }
  updCoins(dt){
    for(const k of this.coins){k.t+=dt;k.wait-=dt;const f=Math.exp(-3*dt);k.vx*=f;k.vy*=f;k.x+=k.vx*dt;k.y+=k.vy*dt;if(this.arena)A.contatti(k,12);
      if(k.wait<=0)for(const c of this.cars){if(c.dead)continue;if(Math.hypot(c.x-k.x,c.y-k.y)<28){k.dead=true;c.coins++;this.e({e:'coin',x:k.x,y:k.y,id:c.id});break}}
      if(k.t>14)k.dead=true;
    }
    this.coins=this.coins.filter(k=>!k.dead);
  }
  /* classifica finale */
  /* classifica finale: a gara chiusa è quella bloccata all'arrivo del terzo */
  results(){return this.state==='fine'?[...this.cars].sort((a,b)=>a.rank-b.rank):[...this.cars].sort((a,b)=>(a.done?a.ft:1e6-this.prog(a))-(b.done?b.ft:1e6-this.prog(b)))}
}
