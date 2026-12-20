/* Effetti sonori della guida, sintetizzati con Web Audio (nessun file): motore, gomme, urti, turbo.
   Usano lo stesso contesto e la stessa uscita della musica, quindi il tasto ♪ spegne anche loro.
   Si sentono solo le auto dei giocatori sullo schermo. */
import {Musica} from './musica.js';
import {MAXS} from './sim.js';

let A=null,bus=null,rumore=null;
const voci=new Map(); // id auto -> nodi del motore e delle gomme

function pronto(){
  const u=Musica.uscita();if(!u)return null;
  if(A!==u.ctx){A=u.ctx;bus=A.createGain();bus.gain.value=.55;bus.connect(u.out);rumore=null;voci.clear()}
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

export const Suoni={
  /* ogni fotogramma: auto dei giocatori sullo schermo */
  aggiorna(cars,attivo){
    if(!pronto())return;const t=A.currentTime,k=1/Math.sqrt(Math.max(1,cars.length));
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
  silenzio(){if(!A)return;const t=A.currentTime;for(const v of voci.values()){v.g.gain.setTargetAtTime(0,t,.05);v.gg.gain.setTargetAtTime(0,t,.05)}},
  /* uscita dalla gara: smonta tutto */
  reset(){for(const v of voci.values())v.stop();voci.clear()},
};
