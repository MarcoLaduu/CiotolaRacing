/* Tasti della tastiera personalizzabili (da solo, G1, G2), salvati nel browser, con ritorno ai predefiniti.
   Ogni azione ha due tasti. Un tasto non può fare due cose nello stesso schema, e G1 e G2 (che giocano
   insieme sulla stessa tastiera) non possono condividerlo: se lo scegli, i due tasti si scambiano.
   La schermata COMANDI si apre dal menu principale e dalla pausa. */
import {apriDisponi,Disposizione} from './disponi.js';

export const AZIONI=[['up','Accelera'],['down','Freno'],['left','Sinistra'],['right','Destra'],['hb','Derapata'],['fire','Spara'],['ult','Mossa finale']];
const NOME_AZ=Object.fromEntries(AZIONI);
export const SCHEMI_N={solo:'Da solo',p1:'G1',p2:'G2'};
const BASE={
  solo:{up:['ArrowUp','KeyW'],down:['ArrowDown','KeyS'],left:['ArrowLeft','KeyA'],right:['ArrowRight','KeyD'],hb:['Space',null],fire:['KeyX','KeyK'],ult:['KeyC','KeyL']},
  p1:{up:['KeyW',null],down:['KeyS',null],left:['KeyA',null],right:['KeyD',null],hb:['Space',null],fire:['KeyF',null],ult:['KeyG',null]},
  p2:{up:['ArrowUp',null],down:['ArrowDown',null],left:['ArrowLeft',null],right:['ArrowRight',null],hb:['ShiftRight',null],fire:['Period','Numpad0'],ult:['Slash','Numpad1']},
};
/* pausa e navigazione dei riquadri */
const RISERVATI=new Set(['Escape','KeyP','Tab','MetaLeft','MetaRight','OSLeft','OSRight','ContextMenu']);
const KEY='ciotola_tasti';
const copia=o=>JSON.parse(JSON.stringify(o));
/* schemi che si giocano nello stesso momento: lì un tasto deve essere unico */
const gruppo=s=>s==='solo'?['solo']:['p1','p2'];

function carica(){
  const t=copia(BASE);
  try{const x=JSON.parse(localStorage.getItem(KEY)||'null');
    if(x)for(const s in BASE)for(const[a]of AZIONI){const v=x[s]&&x[s][a];if(Array.isArray(v))t[s][a]=[0,1].map(i=>typeof v[i]==='string'&&!RISERVATI.has(v[i])?v[i]:null)}}catch(e){}
  return t;
}
let T=carica(),mappa=null;
const ascolta=new Set();
function cambiato(){mappa=null;try{localStorage.setItem(KEY,JSON.stringify(T))}catch(e){}ascolta.forEach(f=>f())}

/* nomi dei tasti: quello vero della tastiera se il browser lo sa dire, altrimenti quello di una tastiera italiana */
let layout=null;
try{navigator.keyboard&&navigator.keyboard.getLayoutMap().then(m=>{layout=m;ascolta.forEach(f=>f())}).catch(()=>{})}catch(e){}
const NOMI={ArrowUp:'▲',ArrowDown:'▼',ArrowLeft:'◀',ArrowRight:'▶',Space:'SPAZIO',ShiftLeft:'SHIFT SX',ShiftRight:'SHIFT DX',ControlLeft:'CTRL SX',ControlRight:'CTRL DX',
  AltLeft:'ALT',AltRight:'ALT GR',Enter:'INVIO',NumpadEnter:'INVIO TN',Backspace:'⌫',CapsLock:'MAIUSC',Insert:'INS',Home:'HOME',End:'FINE',PageUp:'PAG ▲',PageDown:'PAG ▼',Delete:'CANC'};
const IT={Period:'.',Comma:',',Slash:'-',Minus:"'",Equal:'ì',Semicolon:'ò',Quote:'à',BracketLeft:'è',BracketRight:'+',Backslash:'ù',Backquote:'\\',IntlBackslash:'<'};
export function nomeTasto(c){
  if(!c)return'—';if(NOMI[c])return NOMI[c];
  if(/^Numpad/.test(c))return'TN '+({Add:'+',Subtract:'-',Multiply:'*',Divide:'/',Decimal:'.'}[c.slice(6)]||c.slice(6));
  const l=layout&&layout.get(c);if(l&&l.trim())return l.toUpperCase();
  if(/^Key/.test(c))return c.slice(3);if(/^Digit/.test(c))return c.slice(5);
  return IT[c]||c.toUpperCase();
}

export const Tasti={
  on(f){ascolta.add(f)},
  /* codice del tasto → azione, schema per schema (per la gara) */
  mappa(){if(!mappa){mappa={};for(const s in T){mappa[s]={};for(const a in T[s])for(const c of T[s][a])if(c)mappa[s][c]=a}}return mappa},
  get(s,a){return T[s][a]},
  /* testo per il pannello della mossa: "premi C" */
  primo(s,a){const c=T[s][a].find(Boolean);return c?nomeTasto(c):null},
  /* mette il tasto code al posto i dell'azione a nello schema s; risponde con un messaggio da mostrare */
  assegna(s,a,i,code){
    if(RISERVATI.has(code))return{ok:false,msg:'Esc, P e Tab servono per la pausa e i menu: scegli un altro tasto.'};
    const vecchio=T[s][a][i];if(vecchio===code)return{ok:true,msg:''};
    let msg='';
    for(const s2 of gruppo(s))for(const[a2]of AZIONI)T[s2][a2].forEach((c,i2)=>{
      if(c!==code||(s2===s&&a2===a&&i2===i))return;
      T[s2][a2][i2]=vecchio;
      const dove=NOME_AZ[a2]+(s2!==s?' di '+SCHEMI_N[s2]:'');
      msg=vecchio?nomeTasto(code)+' era su '+dove+': scambiato con '+nomeTasto(vecchio)+'.':nomeTasto(code)+' tolto da '+dove+'.';
      if(!T[s2][a2].some(Boolean))msg+=' Attenzione: '+dove+' è rimasto senza tasti.'});
    T[s][a][i]=code;cambiato();return{ok:true,msg};
  },
  togli(s,a,i){T[s][a][i]=null;cambiato();return T[s][a].some(Boolean)?'':'Attenzione: '+NOME_AZ[a]+' è rimasto senza tasti.'},
  reset(){T=copia(BASE);cambiato()},
};

/* ---------- schermata COMANDI ---------- */
const $=id=>document.getElementById(id);
const ov=$('tastiOv'),tab=$('tastiTab'),msgEl=$('tastiMsg');
let schema='solo',attesa=null,da=null,dopo=null;
const AIUTO='Tocca un tasto e premi quello nuovo. CANC lo toglie, ESC annulla.';
function disegna(){
  document.querySelectorAll('#tastiSchemi button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===schema));
  tab.innerHTML='';
  for(const[a,n]of AZIONI){const tr=document.createElement('tr');const th=document.createElement('th');th.textContent=n;tr.append(th);
    T[schema][a].forEach((c,i)=>{const td=document.createElement('td'),b=document.createElement('button');b.type='button';b.className='tasto';
      const qui=attesa&&attesa.a===a&&attesa.i===i;b.textContent=qui?'PREMI…':nomeTasto(c);b.classList.toggle('vuoto',!c&&!qui);b.classList.toggle('attesa',!!qui);
      b.setAttribute('aria-label',n+', tasto '+(i+1)+': '+(c?nomeTasto(c):'nessuno'));
      b.addEventListener('click',()=>{attesa={a,i};msgEl.textContent='Premi il nuovo tasto per '+n+'…';disegna();b.focus()});
      td.append(b);tr.append(td)});
    tab.append(tr)}
}
function scrivi(t){msgEl.textContent=t||AIUTO}
/* da: tasto da rimettere a fuoco alla chiusura · dopo: cosa fare alla chiusura (dalla pausa: riaprirla) */
export function apriComandi(origine,quando){
  da=origine||null;dopo=quando||null;attesa=null;scrivi();disegna();ov.hidden=false;
  const b=ov.querySelector('#tastiSchemi button[aria-pressed="true"]')||$('tastiChiudi');b.focus({preventScroll:true});
}
function chiudi(){ov.hidden=true;attesa=null;if(da&&da.offsetParent)da.focus({preventScroll:true});da=null;const f=dopo;dopo=null;f&&f()}
document.querySelectorAll('#tastiSchemi button').forEach(b=>b.addEventListener('click',()=>{schema=b.dataset.s;attesa=null;scrivi();disegna()}));
$('tastiChiudi').addEventListener('click',chiudi);
$('tastiReset').addEventListener('click',()=>{Tasti.reset();attesa=null;scrivi('Tasti tornati quelli predefiniti.');disegna()});
$('tastiDisponi').addEventListener('click',()=>{const f=dopo;dopo=null;ov.hidden=true;apriDisponi('gara',()=>{dopo=f;ov.hidden=false;$('tastiDisponi').focus()})});
$('tastiDispReset').addEventListener('click',()=>{Disposizione.reset('gara');Disposizione.reset('pad');scrivi('Tasti a schermo tornati al loro posto e alla dimensione normale.')});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.btnComandi');if(b)apriComandi(b)});
/* in cattura: mentre la schermata è aperta, la gara e i menu sotto non ricevono i tasti */
addEventListener('keydown',e=>{
  if(ov.hidden)return;
  if(attesa&&!e.isTrusted){e.stopPropagation();return} /* tasti finti del controller: non diventano comandi */
  if(attesa){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
    const {a,i}=attesa;attesa=null;
    if(e.code==='Escape')scrivi();
    else if(e.code==='Delete')scrivi(Tasti.togli(schema,a,i));
    else{const r=Tasti.assegna(schema,a,i,e.code);scrivi(r.msg)}
    disegna();const bs=tab.querySelectorAll('tr')[AZIONI.findIndex(x=>x[0]===a)];if(bs)bs.querySelectorAll('.tasto')[i].focus();return}
  if(e.key==='Escape'){e.preventDefault();chiudi()}
  else if(e.key==='Tab'){const bs=[...ov.querySelectorAll('button')].filter(b=>b.offsetParent);const k=bs.indexOf(document.activeElement);e.preventDefault();bs[(k+(e.shiftKey?-1:1)+bs.length)%bs.length].focus()}
  e.stopPropagation();
},true);
/* la tastiera serve solo dove c'è; i tasti a schermo solo sui dispositivi touch */
$('tastiTast').hidden=!matchMedia('(any-pointer:fine)').matches&&matchMedia('(pointer:coarse)').matches;
$('tastiTouch').hidden=!matchMedia('(any-pointer:coarse)').matches;
Tasti.on(()=>{if(!ov.hidden)disegna()});
