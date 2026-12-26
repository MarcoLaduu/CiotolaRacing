/* Bilanciamento delle mosse finali: gare tra computer senza grafica, su tutti i core.
   Ogni gara si corre due volte con lo stesso seme: normale, e con la mossa di un pilota a caso spenta.
   Valore della mossa = posizioni che quel pilota perde quando non ce l'ha (più alto = mossa più forte).
     node scripts/bilancia.js [gare=2000] [livello=normale] [auto=6]
   Nota: tra computer il Virus vale meno che contro un giocatore (a lui inverte i comandi, al computer no). */
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';

const DT=1/60,MAX_T=900;
/* generatore pseudo-casuale con seme: le due corse di una gara partono identiche */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

if(isMainThread){
  const N=+process.argv[2]||2000,diff=process.argv[3]||'normale',nAuto=+process.argv[4]||6;
  const {CARS}=await import('../src/contenuti/auto.js');
  const {MOSSE}=await import('../src/gara/sim.js');
  const {PISTE}=await import('../src/contenuti/pista.js');
  const W=Math.max(1,cpus().length-1),t0=Date.now();
  const gare=[];const r=mulberry(12345);
  for(let g=0;g<N;g++){const pil=CARS.map((_,i)=>i).sort(()=>r()-.5).slice(0,nAuto);gare.push({seme:(r()*2**31)|0,pista:PISTE[g%PISTE.length].id,pil,spenta:pil[(r()*nAuto)|0]})}
  const parti=Array.from({length:W},(_,w)=>gare.filter((_,g)=>g%W===w));
  const ris=(await Promise.all(parti.map(p=>new Promise((ok,ko)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:{gare:p,diff}});w.on('message',ok);w.on('error',ko)})))).flat();
  const S=CARS.map(()=>({n:0,pos:0,vince:0,podio:0,usi:0,dn:0,delta:0,d2:0,tempo:0}));
  for(const g of ris){
    for(const[ci,pos,usi]of g.base){const s=S[ci];s.n++;s.pos+=pos;s.vince+=pos===1;s.podio+=pos<=3;s.usi+=usi}
    const a=g.base.find(x=>x[0]===g.spenta)[1],b=g.senza.find(x=>x[0]===g.spenta)[1],s=S[g.spenta];s.dn++;s.delta+=b-a;s.d2+=(b-a)**2;
  }
  const f=(x,d=2)=>x.toFixed(d).padStart(6);
  console.log(`\n${N} gare · computer ${diff} · ${nAuto} auto · ${((Date.now()-t0)/1000).toFixed(0)} s · durata media ${(ris.reduce((a,g)=>a+g.t,0)/ris.length).toFixed(0)} s\n`);
  console.log('Pilota        Mossa          pos.med  vittorie  podio  mosse/gara   VALORE ± err');
  S.forEach((s,ci)=>{const m=s.delta/(s.dn||1),sd=Math.sqrt(Math.max(0,s.d2/(s.dn||1)-m*m)),err=sd/Math.sqrt(s.dn||1);
    console.log(CARS[ci].p.padEnd(13)+' '+MOSSE[ci].padEnd(13)+f(s.pos/s.n)+'   '+f(100*s.vince/s.n,0)+'%  '+f(100*s.podio/s.n,0)+'%   '+f(s.usi/s.n,1)+'      '+f(m)+' ± '+err.toFixed(2))});
}else{
  globalThis.localStorage={getItem:()=>null,setItem(){}};
  const {Sim}=await import('../src/gara/sim.js');
  const corri=(g,spenta)=>{
    const vero=Math.random;Math.random=mulberry(g.seme);
    try{
      const S=new Sim({racers:g.pil.map((ci,i)=>({id:'c'+i,ci})),diff:workerData.diff,pista:g.pista});
      if(spenta!==undefined)S.cars.find(c=>c.ci===spenta).car=0;
      const usi={};let t=0;
      while(S.state!=='fine'&&t<MAX_T){S.step(DT,{});t+=DT;for(const e of S.ev)if(e.e==='mossa')usi[e.id]=(usi[e.id]||0)+1}
      return{t,r:S.results().map((c,i)=>[c.ci,i+1,usi[c.id]||0])};
    }finally{Math.random=vero}
  };
  const out=workerData.gare.map(g=>{const a=corri(g),b=corri(g,g.spenta);return{spenta:g.spenta,t:a.t,base:a.r,senza:b.r}});
  parentPort.postMessage(out);
}
