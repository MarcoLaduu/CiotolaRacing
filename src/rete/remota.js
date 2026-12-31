/* Gara vista da un ospite online: non calcola niente, ricostruisce lo stato dalle istantanee dell'host
   (predizione con la velocità + smussatura) così l'auto si muove fluida anche con 20 aggiornamenti al secondo. */
import {Sim,FX,DRIFT} from '../gara/sim.js';

const IMPORTANTI=new Set(['boom','lap','finish','coin','via','flat','molotov','respawn','mossa','preso','pestone','ganasce','tilt','punto','corto','impiattato','blast','launch','posa','lancio','fine']);
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;

/* --- lato host: impacchetta lo stato --- */
export function istantanea(S){
  return{t:'s',st:S.state,ct:r2(S.countT),rt:r2(S.raceT),sl:r2(S.slowT),
    c:S.cars.map(c=>[r1(c.x),r1(c.y),r3(c.a),r1(c.vx),r1(c.vy),r1(c.vs),(c.dead?1:0)|(c.off?2:0)|(c.thr?4:0)|(c.hb?8:0)|(c.over?16:0)|(c.done?32:0)|(c.slip?64:0)|(c.flat>0?128:0)|(c.turboT>0?256:0)|(c.sterro?2048:0)|(c.contro?4096:0)|(c.driftT>DRIFT[3]?1024:c.driftT>DRIFT[2]?512:0),r1(c.hp),r2(c.heat),r2(c.secT),c.rank,c.lap,c.coins,r2(c.best),r2(c.ft),r2(Math.max(0,c.inv)),r2(Math.max(0,c.flashT)),r2(Math.max(0,c.muzT)),r2(c.ult),FX.map(k=>r1(c.fx[k])),c.towBy,c.kills,c.morti]),
    b:S.bullets.map(b=>[r1(b.x),r1(b.y),r1(b.vx),r1(b.vy),b.scl]),
    p:S.proj.map(p=>[p.id,p.t,r1(p.x),r1(p.y),r3(p.a||0),r1(p.v||0),r1(p.vx||0),r1(p.vy||0),r2(p.t0),p.dur||0]),
    h:S.hz.map(h=>[h.id,h.t,r1(h.x),r1(h.y),r3(h.a||0),r2(h.arm),r2(h.life),h.r||0]),
    k:S.coins.map(k=>[r1(k.x),r1(k.y),r2(k.t)]),
    e:S.ev.filter(e=>!IMPORTANTI.has(e.e))};
}
export const eventiImportanti=S=>S.ev.filter(e=>IMPORTANTI.has(e.e));
export const comprimiInput=i=>[i.thr?1:0,i.brk?1:0,Math.round((i.steer||0)*100)/100,i.hb?1:0,i.fire?1:0,i.ult?1:0,i.auto?1:0];
export const espandiInput=i=>({thr:i[0]?1:0,brk:i[1]?1:0,steer:Math.max(-1,Math.min(1,+i[2]||0)),hb:i[3]?1:0,fire:i[4]?1:0,alt:0,ult:i[5]?1:0,auto:i[6]?1:0});

/* --- lato ospite --- */
export class SimRemota extends Sim{
  constructor({racers,laps,me,invia,pista,modo}){super({racers,laps,pista,modo});this.me=me;this.invia=invia;this.pend=[];this.sendN=0;this.lastIn='';this.cosm=[]}
  snap(o){
    this.state=o.st;this.countT=o.ct;this.raceT=o.rt;this.slowT=o.sl;
    o.c.forEach((s,i)=>{const c=this.cars[i];if(!c)return;
      c._t={x:s[0],y:s[1],a:s[2],vx:s[3],vy:s[4]};if(!c._init){c.x=s[0];c.y=s[1];c.a=s[2];c._init=1}
      const f=s[6];c.vs=s[5];c.dead=!!(f&1);c.off=!!(f&2);c.thr=f&4?1:0;c.hb=f&8?1:0;c.over=!!(f&16);c.done=!!(f&32);c.slip=!!(f&64);c.flat=f&128?1:0;c.turboT=f&256?1:0;c.sterro=!!(f&2048);c.contro=!!(f&4096);c.driftT=f&1024?DRIFT[3]+.01:f&512?DRIFT[2]+.01:0;
      c.hp=s[7];c.heat=s[8];c.secT=s[9];c.rank=s[10];c.lap=s[11];c.coins=s[12];c.best=s[13];c.ft=s[14];c.inv=s[15];c.flashT=s[16];c.muzT=s[17];c.ult=s[18];FX.forEach((k,j)=>c.fx[k]=s[19][j]);c.towBy=s[20];c.kills=s[21]||0;c.morti=s[22]||0});
    this.bullets=o.b.map(b=>({x:b[0],y:b[1],vx:b[2],vy:b[3],scl:b[4]}));
    this.proj=o.p.map(p=>({id:p[0],t:p[1],x:p[2],y:p[3],a:p[4],v:p[5],vx:p[6],vy:p[7],t0:p[8],dur:p[9],h:p[9]?Math.sin(Math.PI*Math.min(1,p[8]/p[9])):0}));
    this.hz=o.h.map(h=>({id:h[0],t:h[1],x:h[2],y:h[3],a:h[4],arm:h[5],life:h[6],r:h[7]}));
    this.coins=o.k.map(k=>({x:k[0],y:k[1],t:k[2],vx:0,vy:0}));
    if(o.e&&o.e.length)this.cosm.push(...o.e);
  }
  eventi(ev){this.pend.push(...ev)}
  step(dt,inputs){
    this.ev=this.pend.concat(this.cosm);this.pend=[];this.cosm=[];
    // il mio comando all'host
    const i=comprimiInput(inputs[this.me]||{}),s=i.join();
    if(s!==this.lastIn||++this.sendN>=6){this.invia({t:'in',i},true);this.lastIn=s;this.sendN=0}
    const k=Math.min(1,9*dt);
    for(const c of this.cars){const t=c._t;if(!t)continue;
      t.x+=t.vx*dt;t.y+=t.vy*dt;
      c.vx=t.vx;c.vy=t.vy;c.x+=c.vx*dt+(t.x-c.x-c.vx*dt)*k;c.y+=c.vy*dt+(t.y-c.y-c.vy*dt)*k;
      let da=t.a-c.a;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;c.a+=da*Math.min(1,14*dt);
      if(c.inv>0)c.inv-=dt;c.flashT-=dt;c.muzT-=dt;for(const k of FX)if(c.fx[k]>0)c.fx[k]=Math.max(0,c.fx[k]-dt)}
    for(const b of this.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt}
    for(const p of this.proj){p.t0+=dt;if(p.t==='razzo'||p.t==='sfera'||p.t==='siringa'||p.t==='culurgione'){p.x+=Math.cos(p.a)*p.v*dt;p.y+=Math.sin(p.a)*p.v*dt}else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.h=Math.sin(Math.PI*Math.min(1,p.t0/p.dur))}}
    for(const k2 of this.coins)k2.t+=dt;
    this.clock+=dt;if(this.state==='count')this.countT-=dt;else this.raceT+=dt;
    if(this.slowT>0)this.slowT-=dt;
  }
  results(){return[...this.cars].sort((a,b)=>a.rank-b.rank)}
}
