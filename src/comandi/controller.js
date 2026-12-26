/* Controller (Gamepad API, layout standard): si somma a tastiera e touch, non li sostituisce.
   In gara:  A o RT gas · B o LT freno · X o LB derapata · RB fuoco · Y mossa finale · Start pausa.
   Nei menu: croce o levetta spostano la selezione · A conferma · B torna indietro · LB/RB scorrono tutti i tasti.
   2 giocatori: il primo controller è G1, il secondo G2. */
const BT={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,START:9,SU:12,GIU:13,SX:14,DX:15};
const DEAD=.22;               // zona morta radiale della levetta
const RIPETI=[.38,.13];       // croce tenuta nei menu: prima ripetizione, poi ogni...
const INDIETRO=['tastiChiudi','dispAnnulla','pistaChiudi','resume','nomeAnnulla','mBack','gback','onBack','padBack'];
let pads=[],prima=[],tTast=0;const tPad=[],rip=[];

const premuto=(g,i)=>{const b=g&&g.buttons[i];return!!(b&&(b.pressed||b.value>.3))};
/* zona morta sulla lunghezza del vettore, poi riscalata: niente diagonali tagliate, niente scatto al bordo */
function levetta(g){const x=g.axes[0]||0,y=g.axes[1]||0,m=Math.hypot(x,y);if(m<=DEAD)return{x:0,y:0};const k=Math.min(1,(m-DEAD)/(1-DEAD))/m;return{x:x*k,y:y*k}}
const play=()=>document.getElementById('play');
const vede=el=>!!el&&!el.hidden&&el.getClientRects().length>0;
const modale=()=>['tastiOv','pistaOv','pauseOv','endOv','nomeOv','installaOv'].map(id=>document.getElementById(id)).find(vede);
const inGara=()=>!play().hidden&&!modale();
const visibile=el=>!el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length>0;
function candidati(){const scope=modale()||document;return[...scope.querySelectorAll('button,a[href],input,select,[tabindex]:not([tabindex="-1"])')].filter(visibile)}
function metti(el){if(!el)return;document.body.classList.add('padnav');el.focus({preventScroll:false});el.scrollIntoView&&el.scrollIntoView({block:'nearest'})}
/* selezione spaziale: il tasto più vicino nella direzione, preferendo quelli allineati */
function sposta(dx,dy){const cs=candidati();if(!cs.length)return;const a=document.activeElement;
  if(!a||!cs.includes(a)){metti(cs[0]);return}
  const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bd=1e9;
  for(const el of cs){if(el===a)continue;const q=el.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy,lungo=x*dx+y*dy;if(lungo<=2)continue;
    const d=lungo+2.5*Math.abs(x*dy-y*dx);if(d<bd){bd=d;best=el}}
  if(best)metti(best)}
function scorri(v){const cs=candidati();if(!cs.length)return;const i=cs.indexOf(document.activeElement);metti(cs[(i<0?0:i+v+cs.length)%cs.length])}
/* tasti finti per le schermate che ascoltano già la tastiera (scelta del pilota, Invio, Esc) */
function tasto(key,code){const t=document.activeElement&&document.activeElement!==document.body?document.activeElement:document.body;
  const ok=t.dispatchEvent(new KeyboardEvent('keydown',{key,code:code||key,bubbles:true,cancelable:true}));t.dispatchEvent(new KeyboardEvent('keyup',{key,code:code||key,bubbles:true}));return ok}
function direzione(dx,dy){
  /* fuori dalla gara le frecce vanno prima alla schermata (es. scelta del pilota); se nessuno le usa, si sposta la selezione */
  if(play().hidden){const k=dx>0?'ArrowRight':dx<0?'ArrowLeft':dy>0?'ArrowDown':'ArrowUp';if(!tasto(k))return}
  sposta(dx,dy)}
function conferma(){const a=document.activeElement;if(a&&a!==document.body&&candidati().includes(a)){a.click();return}tasto('Enter')}
function indietro(){for(const id of INDIETRO){const el=document.getElementById(id);if(el&&visibile(el)){el.click();return}}}

function giro(){
  const all=navigator.getGamepads?navigator.getGamepads():[];pads=[...all].filter(g=>g&&g.connected);
  const t=performance.now()/1000;
  pads.forEach((g,i)=>{const p={};for(const n in BT)p[n]=premuto(g,BT[n]);const s=levetta(g);
    p.su=p.SU||s.y<-.6;p.giu=p.GIU||s.y>.6;p.sx=p.SX||s.x<-.6;p.dx=p.DX||s.x>.6;
    const was=prima[i]||{},fronte=n=>p[n]&&!was[n];
    if(Object.values(p).some(Boolean)||Math.abs(g.axes[0]||0)>.5)tPad[i]=t;
    if(fronte('START')){if(!play().hidden)tasto('Escape','Escape');else conferma()}
    if(!inGara()){
      for(const[n,dx,dy]of[['su',0,-1],['giu',0,1],['sx',-1,0],['dx',1,0]]){
        if(fronte(n)){direzione(dx,dy);rip[i]=t+RIPETI[0]}
        else if(p[n]&&t>=(rip[i]||0)){direzione(dx,dy);rip[i]=t+RIPETI[1]}}
      if(fronte('A'))conferma();
      if(fronte('B'))indietro();
      if(fronte('LB'))scorri(-1);if(fronte('RB'))scorri(1)}
    prima[i]=p});
  requestAnimationFrame(giro);
}
addEventListener('keydown',e=>{if(e.isTrusted)tTast=performance.now()/1000},true);
for(const ev of['pointerdown','keydown'])addEventListener(ev,e=>{if(e.isTrusted)document.body.classList.remove('padnav')},true);
requestAnimationFrame(giro);

export const Controller={
  /* comandi di gara del controller i, sommati a quelli della tastiera */
  unisci(inp,i){const g=pads[i];if(!g)return inp;const p=n=>premuto(g,BT[n]),s=levetta(g);
    return{...inp,thr:inp.thr||+(p('A')||p('RT')),brk:inp.brk||+(p('B')||p('LT')),hb:inp.hb||+(p('X')||p('LB')),fire:inp.fire||+p('RB'),ult:inp.ult||+p('Y'),
      steer:inp.steer||(p('DX')-p('SX'))||s.x}},
  /* il giocatore sta usando il controller (più di recente della tastiera)? */
  attivo(i){return!!pads[i]&&(tPad[i]||0)>tTast},
  /* vibrazione negli urti, se il controller la supporta */
  vibra(i,forza,ms=120){const g=pads[i],v=g&&g.vibrationActuator;if(!v||!v.playEffect)return;
    v.playEffect('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,forza),weakMagnitude:Math.min(1,forza*.6)}).catch(()=>{})},
};
