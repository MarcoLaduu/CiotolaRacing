/* Effetti sonori, sintetizzati con Web Audio (nessun file): motore, gomme, urti, turbo, armi, mosse finali, gara.
   Usano lo stesso contesto e la stessa uscita della musica, quindi il tasto ♪ spegne anche loro.
   Motore e gomme: solo le auto dei giocatori sullo schermo. Tutto il resto si sente in base alla distanza dal giocatore più vicino. */
import {Musica} from './musica.js';
import {MAXS,MGS} from '../gara/sim.js';

let A=null,bus=null,rumore=null;
const voci=new Map(); // id auto -> nodi del motore e delle gomme

function pronto(){
  const u=Musica.uscita();if(!u)return null;
  if(A!==u.ctx){A=u.ctx;bus=A.createGain();bus.gain.value=.55;const lim=A.createDynamicsCompressor();lim.threshold.value=-16;lim.knee.value=6;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.18;bus.connect(lim);lim.connect(u.out);attivi=0;acqua=null;rumore=null;voci.clear()}
  if(!rumore){const n=A.sampleRate,b=A.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;rumore=b}
  return A;
}
const loopRumore=()=>{const s=A.createBufferSource();s.buffer=rumore;s.loop=true;return s};

function voce(id){
  let v=voci.get(id);if(v)return v;
  const o1=A.createOscillator(),o2=A.createOscillator(),lp=A.createBiquadFilter(),g=A.createGain();
  o1.type='sawtooth';o2.type='square';lp.type='lowpass';lp.frequency.value=500;g.gain.value=0;
  o1.connect(lp);o2.connect(lp);lp.connect(g);g.connect(bus);
  const ns=loopRumore(),bp=A.createBiquadFilter(),gg=A.createGain();
  bp.type='bandpass';bp.Q.value=7;bp.frequency.value=1500;gg.gain.value=0;
  ns.connect(bp);bp.connect(gg);gg.connect(bus);
  o1.start();o2.start();ns.start();
  v={o1,o2,lp,g,bp,gg,stop(){for(const n of[o1,o2,ns])try{n.stop()}catch(e){}g.disconnect();gg.disconnect()}};
  voci.set(id,v);return v;
}

/* ---------- colpi singoli ---------- */
let attivi=0,orecchie=[],acqua=null,ultBoom=0,catena=0;
const MAXV=30,LONTANO=950,raff=new Map();
const caso=(a,b)=>a+Math.random()*(b-a);
/* volume (e lato, con un solo giocatore) di un suono nel punto x,y; null se è troppo lontano */
function posto(x,y){
  if(x===undefined||!orecchie.length)return{g:1,p:0};
  let d=1e9,dx=0;for(const o of orecchie){const k=Math.hypot(x-o.x,y-o.y);if(k<d){d=k;dx=x-o.x}}
  if(d>LONTANO)return null;const v=1-d/LONTANO;return{g:v*v,p:orecchie.length===1?Math.max(-.7,Math.min(.7,dx/600)):0};
}
/* apre un'uscita per un suono e restituisce due strumenti: r = rumore filtrato, n = nota. Tempi in secondi da adesso. */
function suono(x,y,vol,fn,forte){
  if(Musica.spenta||!pronto()||A.state!=='running'||(attivi>=MAXV&&!forte))return;
  const q=posto(x,y);if(!q||q.g*vol<.01)return;
  const t=A.currentTime,out=A.createGain();out.gain.value=q.g*vol;
  if(q.p&&A.createStereoPanner){const s=A.createStereoPanner();s.pan.value=q.p;out.connect(s);s.connect(bus)}else out.connect(bus);
  const busta=(o,g,at,dur,att)=>{const e=A.createGain(),a=t+at;e.gain.setValueAtTime(.0001,a);e.gain.linearRampToValueAtTime(g,a+att);e.gain.exponentialRampToValueAtTime(.0001,a+dur);o.connect(e);e.connect(out);attivi++;return a};
  const fine=(o,a,dur)=>{o.onended=()=>{attivi--};o.stop(a+dur+.02)};
  fn((tipo,f0,f1,dur,g,at=0,Q=1,att=.004)=>{const s=A.createBufferSource(),f=A.createBiquadFilter();s.buffer=rumore;s.loop=true;f.type=tipo;f.Q.value=Q;s.connect(f);const a=busta(f,g,at,dur,att);
      f.frequency.setValueAtTime(f0,a);f.frequency.exponentialRampToValueAtTime(f1,a+dur);s.start(a,Math.random()*.9);fine(s,a,dur)},
    (tipo,f0,f1,dur,g,at=0,att=.004)=>{const o=A.createOscillator();o.type=tipo;const a=busta(o,g,at,dur,att);o.frequency.setValueAtTime(f0,a);o.frequency.exponentialRampToValueAtTime(f1,a+dur);o.start(a);fine(o,a,dur)});
}
/* Colpo di mitragliatrice: secco la leggera, più pieno la pesante. Se ne sentono decine al secondo, quindi la forma d'onda
   si calcola una volta sola (rumore filtrato più un colpo basso) e ogni sparo è un solo nodo sull'uscita fissa di quell'auto. */
const colpi={};
function colpoMg(arma){
  if(colpi[arma]&&colpi[arma].sampleRate===A.sampleRate)return colpi[arma];
  const h=arma==='pesante',R=A.sampleRate,n=Math.round(R*(h?.1:.07)),b=A.createBuffer(1,n,R),d=b.getChannelData(0);let lo=0,hi=0,f=0;
  for(let i=0;i<n;i++){const t=i/R,u=i/n,k=1-Math.exp(-6.283*((h?2600:4200)*(1-u*.75))/R);lo+=k*(Math.random()*2-1-lo);hi+=.06*(lo-hi);
    f+=((h?150:230)*(1-u*.65))/R;d[i]=((lo-hi)*1.1+(f%1<.5?.32:-.32))*Math.exp(-t*(h?38:62))*Math.min(1,i/20)*(1-u)}
  return colpi[arma]=b;
}
function sparo(c,mia,r){
  if(Musica.spenta||!pronto()||A.state!=='running')return;const q=posto(c.x,c.y);if(!q)return;
  if(!r.g||r.g.context!==A){r.g=A.createGain();r.p=A.createStereoPanner?A.createStereoPanner():null;if(r.p){r.g.connect(r.p);r.p.connect(bus)}else r.g.connect(bus)}
  r.g.gain.value=q.g*(mia?.34:.2);if(r.p)r.p.pan.value=q.p;
  const s=A.createBufferSource();s.buffer=colpoMg(c.pri);s.playbackRate.value=caso(.93,1.07);s.connect(r.g);s.start();
}

const MOSSA={
  fumo:(r)=>{r('bandpass',900,300,1.3,.8,0,.7,.15)},
  blocco:(r,n)=>{for(let i=0;i<4;i++)n('square',i%2?587:784,i%2?580:775,.2,.22,i*.2,.01)},
  sfera:(r,n)=>{for(let i=0;i<5;i++)n('sine',420+i*130,620+i*150,.1,.5,i*.07)},
  pestone:(r,n)=>{n('sine',1500,240,.95,.32,0,.05)},
  calcio:(r,n)=>{r('bandpass',400,2600,.22,1,0,1.5,.05);n('sine',150,42,.3,1,.16);r('lowpass',900,120,.25,.9,.16)},
  seduta:(r,n)=>{r('bandpass',1700,240,1.1,.9,0,1.2,.08);for(let i=0;i<4;i++)n('sine',190+i*30,330+i*30,.08,.35,.55+i*.13);n('triangle',523,523,.3,.35,1.05);n('triangle',784,784,.4,.35,1.15)},
  rimorchio:(r,n)=>{for(let i=0;i<6;i++){n('square',1250+i%2*420,1100,.05,.22,i*.07);r('highpass',3200,3000,.04,.3,i*.07)}n('sawtooth',90,60,.3,.5,.42)},
  vaccino:(r,n)=>{for(let i=0;i<3;i++){r('highpass',2600,5200,.13,.55,i*.1);n('sine',880,1500,.09,.35,i*.1)}},
  visualizzato:(r,n)=>{n('sine',880,880,.12,.5);n('sine',1318,1318,.22,.5,.11);r('highpass',4000,900,.7,.18,.1,1,.2)},
  virus:(r,n)=>{for(let i=0;i<10;i++){const f=caso(140,1900);n('square',f,f*caso(.5,1.6),.06,.22,i*.055)}},
  culurgiones:(r,n)=>{for(let i=0;i<3;i++){r('bandpass',caso(500,800),caso(1600,2400),.16,.7,i*.09,1.5,.02);n('sine',caso(300,380),caso(140,180),.12,.35,i*.09)}r('highpass',2600,1200,.5,.25,.05,1,.15)},
  corto:(r,n)=>{for(let i=0;i<6;i++){r('highpass',caso(1500,4200),900,.06,.8,i*.07);n('sawtooth',caso(70,130),50,.07,.5,i*.07)}},
};
const EV={
  blast:(e)=>suono(e.x,e.y,.75,(r,n)=>{r('lowpass',3600,240,.26,1,0,.7,.001);n('sine',170,45,.2,.9,0,.001);r('highpass',2400,1800,.05,.25,.3);r('highpass',1900,1500,.05,.25,.4)}),
  launch:(e)=>suono(e.x,e.y,.65,(r,n)=>{r('bandpass',500,2700,.55,1,0,1,.03);n('sawtooth',90,190,.4,.35,0,.03)}),
  lancio:(e)=>suono(e.x,e.y,.5,(r,n)=>{if(e.t==='granate'){n('sine',240,85,.16,1,0,.001);r('lowpass',900,300,.09,.6)}else r('bandpass',700,1900,.24,.8,0,2,.05)}),
  posa:(e)=>suono(e.x,e.y,.5,(r,n)=>{if(e.t==='mina'){n('square',210,120,.05,.5);n('square',1450,1450,.05,.3,.16);n('square',1450,1450,.05,.3,.3)}else for(let i=0;i<6;i++)n('triangle',caso(1900,3600),1500,.05,.35,i*.035)}),
  molotov:(e)=>suono(e.x,e.y,.6,(r,n)=>{for(let i=0;i<4;i++)n('triangle',caso(2400,4800),2000,.07,.3,i*.02);r('lowpass',350,1500,.8,1,.05,.7,.12)}),
  impiattato:(e)=>suono(e.x,e.y,.55,(r,n)=>{r('lowpass',1400,300,.22,1,0,1.2,.002);n('sine',220,90,.12,.6)}),
  splat:(e)=>suono(e.x,e.y,.3,(r)=>{r('lowpass',1100,260,.14,.8,0,1,.002)}),
  flat:(e,o)=>suono(o&&o.x,o&&o.y,.6,(r,n)=>{r('highpass',3800,900,.5,.7);n('sine',180,60,.12,.8)}),
  coin:(e)=>suono(e.x,e.y,.24,(r,n)=>{n('square',988,988,.06,.5);n('square',1319,1319,.2,.5,.06)}),
  preso:(e)=>suono(e.x,e.y,.5,(r,n)=>{n('sine',1100,260,.3,.7);for(let i=0;i<3;i++)n('sine',320,300,.09,.6,.35+i*.22)}),
  pestone:(e)=>suono(e.x,e.y,.9,(r,n)=>{n('sine',120,32,.42,1,0,.001);r('lowpass',1300,90,.35,1,0,.7,.001)}),
  ganasce:(e,o)=>suono(o&&o.x,o&&o.y,.4,(r,n)=>{n('square',900,300,.06,.5);n('square',620,200,.09,.5,.09)}),
  tilt:(e,o)=>suono(o&&o.x,o&&o.y,.35,(r,n)=>{for(let i=0;i<5;i++)n('square',caso(200,1300),caso(200,1300),.06,.4,i*.06)}),
  punto:(e)=>suono(e.x,e.y,.45,(r,n)=>{n('sine',1900,900,.08,.7);r('highpass',3000,5000,.16,.5,.04)}),
  respawn:(e,o)=>suono(o&&o.x,o&&o.y,.35,(r,n)=>{n('triangle',330,660,.18,.7);n('triangle',495,990,.22,.6,.1)}),
  mossa:(e)=>MOSSA[e.m]&&suono(e.x,e.y,.6,MOSSA[e.m],true),
  boom:(e)=>{const q=posto(e.x,e.y),t=performance.now();
    /* esplosioni a catena: ognuna più piano della precedente, così non si impasta e non distorce */
    catena=t-ultBoom<140?catena+1:0;ultBoom=t;if(catena>4)return;const k=(e.k||1)*.55**catena;
    suono(e.x,e.y,.8*k,(r,n)=>{r('lowpass',caso(2300,3000),70,.95*k+.2,1,0,.6,.002);n('sine',caso(105,130),26,.65,1,0,.002);r('bandpass',1500,380,.18,.7,0,.7,.001);for(let i=0;i<5;i++)r('highpass',caso(1600,3600),1200,.05,.2,caso(.18,.7))},true);
    if(q&&q.g>.3)Musica.abbassa(1-.6*q.g,.7)},
};

export const Suoni={
  /* evento della simulazione; mio(id) dice se quell'auto è di un giocatore su questo schermo */
  evento(e,auto,mio){
    if(e.e==='lap'){if(mio(e.id))suono(undefined,0,.35,(r,n)=>{n('triangle',784,784,.14,.7);n('triangle',1175,1175,.3,.7,.12)});return}
    if(e.e==='finish'){if(mio(e.id))suono(undefined,0,.4,(r,n)=>{const s=e.rank<=3?[523,659,784,1047]:[523,494,440];s.forEach((f,i)=>n('square',f,f,i===s.length-1?.5:.13,.4,i*.12))},true);return}
    if(e.e==='coin'&&!mio(e.id))return;
    if(EV[e.e])EV[e.e](e,e.id!==undefined?auto(e.id):null);
  },
  /* conferma di un colpo andato a segno: più grave se fa più male */
  colpo(d){suono(undefined,0,.22,(r,n)=>{const f=Math.max(420,1500-d*22)*caso(.96,1.04);n('square',f,f*.7,.05,.6,0,.001);if(d>=20)r('bandpass',900,300,.12,.9)})},
  /* trappole dell'arena: st 1 = avviso, 2 = scatta */
  trappola(q,st){suono(q.x,q.y,st===1?.4:.6,(r,n)=>{
    if(st===1)for(let i=0;i<3;i++)n('square',520,500,.09,.4,i*.4);
    else if(q.t==='lame'){r('highpass',2600,4200,.5,.6,0,1,.02);for(let i=0;i<8;i++)n('sawtooth',620+i%2*160,560,.2,.16,i*.28)}
    else r('lowpass',300,1500,2.2,1,0,.7,.15)})},
  /* 3, 2, 1, via */
  conto(via){suono(undefined,0,.4,(r,n)=>n('square',via?880:440,via?880:440,via?.55:.16,.5),true)},
  /* contromano: due note basse e insistenti, si ripete finché non ti giri */
  contromano(){suono(undefined,0,.32,(r,n)=>{n('square',330,330,.12,.55);n('square',247,247,.18,.55,.15)},true)},
  pronta(){suono(undefined,0,.3,(r,n)=>[659,880,1319].forEach((f,i)=>n('triangle',f,f,.16,.7,i*.07)))},
  /* mitragliatrici: seguono la fiammata della canna, così il ritmo è giusto anche per chi gioca online come ospite.
     Al massimo tre alla volta, le più vicine, con quella del giocatore sempre dentro. */
  raffiche(cars,dt,mio){
    const l=[];for(const c of cars){let r=raff.get(c.id);if(!r)raff.set(c.id,r={on:0,t:0});
      r.on=c.pri&&!c.dead&&c.muzT>0?.1:r.on-dt;r.t-=dt;if(r.on>0&&c.pri&&!c.dead)l.push([mio(c.id)?-1:Math.min(...orecchie.map(o=>Math.hypot(o.x-c.x,o.y-c.y))),c,r])}
    l.sort((a,b)=>a[0]-b[0]);for(const[d,c,r]of l.slice(0,3))if(r.t<=0&&(d<0||d<LONTANO)){r.t=(MGS[c.pri]||MGS.leggera).rate;sparo(c,d<0,r)}
  },
  /* pioggia di sottofondo: k da 0 (niente) a 1 */
  pioggia(k){
    if(!pronto()||(!acqua&&!k))return;
    if(!acqua){const s=loopRumore(),h=A.createBiquadFilter(),l=A.createBiquadFilter(),g=A.createGain();h.type='highpass';h.frequency.value=900;l.type='lowpass';l.frequency.value=4500;g.gain.value=0;s.connect(h);h.connect(l);l.connect(g);g.connect(bus);s.start();acqua={s,g}}
    acqua.g.gain.setTargetAtTime(.025*k,A.currentTime,.3)},
  /* ogni fotogramma: auto dei giocatori sullo schermo */
  aggiorna(cars,attivo){
    orecchie=cars;if(!pronto())return;const t=A.currentTime,k=1/Math.sqrt(Math.max(1,cars.length));
    for(const c of cars){const v=voce(c.id);
      const on=attivo&&!c.dead&&!c.done,spd=Math.hypot(c.vx,c.vy),s=Math.min(1.25,spd/MAXS);
      /* quattro marce: dentro ogni marcia il tono sale, al cambio scende */
      const m=Math.min(3,Math.floor(s*4)),r=Math.min(1,s*4-m),f=48+m*14+r*62+(c.thr?6:0);
      v.o1.frequency.setTargetAtTime(f,t,.04);v.o2.frequency.setTargetAtTime(f/2,t,.04);
      v.lp.frequency.setTargetAtTime(380+(c.thr?700:250)*s,t,.06);
      v.g.gain.setTargetAtTime(on?(.035+(c.thr?.035:0)+.02*s)*k:0,t,.08);
      /* gomme: stridio quando l'auto scivola di lato o si tiene la derapata */
      const sl=on&&!c.off?Math.max(0,Math.min(1,(Math.abs(c.vs)-80)/260))+(c.hb&&spd>120?.25:0):0;
      v.bp.frequency.setTargetAtTime(1300+500*Math.min(1,sl)+60*Math.sin(t*23),t,.05);
      v.gg.gain.setTargetAtTime(Math.min(.14,sl*.14)*k,t,.05);
    }
  },
  /* botta: rumore filtrato più un colpo basso; k come negli eventi 'shake' */
  urto(k){
    if(!pronto()||k<1)return;const t=A.currentTime,a=Math.min(.5,.06+k*.035),p=.94+Math.random()*.12;
    const s=A.createBufferSource(),lp=A.createBiquadFilter(),g=A.createGain();
    s.buffer=rumore;s.playbackRate.value=p;lp.type='lowpass';lp.frequency.value=700+k*60;
    g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);
    s.connect(lp);lp.connect(g);g.connect(bus);s.start(t,Math.random()*.5);s.stop(t+.25);
    const o=A.createOscillator(),og=A.createGain();o.type='sine';
    o.frequency.setValueAtTime(95*p,t);o.frequency.exponentialRampToValueAtTime(38,t+.18);
    og.gain.setValueAtTime(a*.9,t);og.gain.exponentialRampToValueAtTime(.001,t+.2);
    o.connect(og);og.connect(bus);o.start(t);o.stop(t+.22);
  },
  /* turbo: soffio che sale */
  turbo(lvl){
    if(!pronto())return;const t=A.currentTime,d=.25+.15*lvl;
    const s=A.createBufferSource(),bp=A.createBiquadFilter(),g=A.createGain();
    s.buffer=rumore;bp.type='bandpass';bp.Q.value=2;
    bp.frequency.setValueAtTime(350,t);bp.frequency.exponentialRampToValueAtTime(2200+600*lvl,t+d);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.18+.08*lvl,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+d+.1);
    s.connect(bp);bp.connect(g);g.connect(bus);s.start(t,Math.random()*.4);s.stop(t+d+.15);
  },
  /* pausa e fine gara: zittisce motori e gomme */
  silenzio(){this.pioggia(0);if(!A)return;const t=A.currentTime;for(const v of voci.values()){v.g.gain.setTargetAtTime(0,t,.05);v.gg.gain.setTargetAtTime(0,t,.05)}},
  /* uscita dalla gara: smonta tutto */
  reset(){for(const v of voci.values())v.stop();voci.clear();for(const r of raff.values())if(r.g){r.g.disconnect();r.p&&r.p.disconnect()}raff.clear();orecchie=[];if(acqua){try{acqua.s.stop()}catch(e){}acqua.g.disconnect();acqua=null}},
};
