/* Tasti a schermo spostabili e ridimensionabili: nella gara sul telefono (#play) e nel telefono-controller della TV (#padCtrl).
   Ogni tasto si salva come centro (in frazioni del contenitore) e scala rispetto alla sua dimensione normale.
   Senza una disposizione salvata vale quella di fabbrica del foglio di stile, che cambia da sola con lo schermo. */
const KEY='ciotola_touch';
const S_MIN=.6,S_MAX=2.2;
const DOVE={
  gara:{cont:()=>document.getElementById('play'),tasti:c=>[...c.querySelectorAll('.touch button')]},
  pad:{cont:()=>document.getElementById('padCtrl'),tasti:c=>[...c.querySelectorAll('.cb')]},
};
let dati=(()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return x&&typeof x==='object'?x:{}}catch(e){return{}}})();
const scrivi=()=>{try{localStorage.setItem(KEY,JSON.stringify(dati))}catch(e){}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

function pulisci(cont,tasti){cont.classList.remove('libero');for(const b of tasti)for(const p of['left','top','width','height','--s'])b.style.removeProperty(p)}
/* misura i tasti come li mette il foglio di stile (anche quelli nascosti, come il gas automatico) */
function misura(cont,tasti){
  pulisci(cont,tasti);cont.classList.add('misura');
  const R=cont.getBoundingClientRect(),m={};
  for(const b of tasti){const r=b.getBoundingClientRect();m[b.dataset.k]={w:b.offsetWidth,h:b.offsetHeight,x:(r.left+r.width/2-R.left)/(R.width||1),y:(r.top+r.height/2-R.top)/(R.height||1),s:1}}
  cont.classList.remove('misura');return m;
}
/* mette ogni tasto al suo posto; un tasto senza posizione salvata resta dove sarebbe normalmente */
function metti(cont,tasti,pos,nat){
  const W=cont.clientWidth,H=cont.clientHeight;
  cont.classList.add('libero');
  for(const b of tasti){const k=b.dataset.k,n=nat[k],p=pos[k]||n;if(!n||!p)continue;
    const s=clamp(+p.s||1,S_MIN,S_MAX),mx=n.w*s/2,my=n.h*s/2;
    const x=W>2*mx?clamp(p.x*W,mx,W-mx):W/2,y=H>2*my?clamp(p.y*H,my,H-my):H/2;
    Object.assign(b.style,{left:x/W*100+'%',top:y/H*100+'%',width:n.w+'px',height:n.h+'px'});b.style.setProperty('--s',s)}
}
const visibile=c=>!!c&&!c.hidden&&c.clientWidth>0&&!c.closest('[hidden]');

export const Disposizione={
  /* da chiamare quando il contenitore compare e quando cambia lo schermo */
  applica(tipo){if(ed&&ed.tipo===tipo)return;const D=DOVE[tipo],cont=D.cont();if(!visibile(cont))return;const tasti=D.tasti(cont);
    if(!dati[tipo]){pulisci(cont,tasti);return}
    metti(cont,tasti,dati[tipo],misura(cont,tasti))},
  reset(tipo){delete dati[tipo];scrivi();this.applica(tipo)},
  salvata(tipo){return!!dati[tipo]},
};
addEventListener('resize',()=>{for(const t in DOVE)Disposizione.applica(t)});

/* ---------- editor: trascina un tasto per spostarlo, cursore per la dimensione (del tasto scelto o di tutti) ---------- */
let ed=null;
export function apriDisponi(tipo,fine){
  if(ed)chiudiDisponi(false);
  const D=DOVE[tipo],cont=D.cont();
  const vuoto=tipo==='gara'&&cont.hidden;if(vuoto){cont.hidden=false;cont.classList.remove('tv','multi');cont.classList.add('solotasti')}
  /* i riquadri aperti (la pausa) coprirebbero i tasti: spariscono finché si dispone */
  const coperti=[...cont.querySelectorAll('.ov')].filter(o=>!o.hidden);coperti.forEach(o=>o.hidden=true);
  cont.classList.add('disponi');
  const tasti=D.tasti(cont),nat=misura(cont,tasti);
  let pos={},fabbrica=!dati[tipo];
  for(const k in nat)pos[k]={...nat[k],...(dati[tipo]&&dati[tipo][k]||{})};
  metti(cont,tasti,pos,nat);

  const bar=document.createElement('div');bar.className='dispbar';bar.id='dispBar';
  bar.innerHTML=`<p class="dtit">Trascina i tasti dove vuoi · toccane uno per ridimensionarlo da solo</p>
    <label class="dsize"><span class="dnome">Dimensione: tutti</span><input type="range" min="${S_MIN*100}" max="${S_MAX*100}" step="5" value="100"></label>
    <div class="btns"><button class="go" type="button" data-a="ok">SALVA</button><button class="go wh" type="button" data-a="reset">RIPRISTINA</button><button class="go wh" type="button" id="dispAnnulla" data-a="no">ANNULLA</button></div>`;
  cont.append(bar);
  const range=bar.querySelector('input'),nome=bar.querySelector('.dnome');
  let sel=null,drag=null;
  const etichetta=b=>(b.getAttribute('aria-label')||b.textContent).trim().toUpperCase();
  function aggiorna(){tasti.forEach(b=>b.classList.toggle('sel',b.dataset.k===sel));
    const ks=Object.keys(pos),m=sel?pos[sel].s:ks.reduce((a,k)=>a+pos[k].s,0)/(ks.length||1);
    range.value=Math.round(m*100);nome.textContent='Dimensione: '+(sel?etichetta(tasti.find(b=>b.dataset.k===sel)):'tutti')+' '+Math.round(m*100)+'%'}
  range.addEventListener('input',()=>{const s=range.value/100;for(const k in pos)if(!sel||k===sel)pos[k].s=s;fabbrica=false;metti(cont,tasti,pos,nat);aggiorna()});
  /* in cattura: i tasti non mandano comandi alla gara mentre li sposti */
  const giu=e=>{const b=e.target.closest&&e.target.closest('button');
    if(!b||!tasti.includes(b)){if(!bar.contains(e.target)){sel=null;aggiorna()}return}
    e.preventDefault();e.stopPropagation();sel=b.dataset.k;
    const r=b.getBoundingClientRect();drag={id:e.pointerId,b,dx:e.clientX-(r.left+r.width/2),dy:e.clientY-(r.top+r.height/2)};
    try{b.setPointerCapture(e.pointerId)}catch(_){}aggiorna()};
  const muovi=e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopPropagation();
    const R=cont.getBoundingClientRect(),k=drag.b.dataset.k;
    pos[k]={...pos[k],x:(e.clientX-drag.dx-R.left)/R.width,y:(e.clientY-drag.dy-R.top)/R.height};
    /* resta dentro lo schermo: salvo la posizione già corretta */
    const n=nat[k],s=pos[k].s,mx=n.w*s/2/R.width,my=n.h*s/2/R.height;pos[k].x=clamp(pos[k].x,mx,1-mx);pos[k].y=clamp(pos[k].y,my,1-my);
    fabbrica=false;metti(cont,tasti,pos,nat)};
  const su=e=>{if(drag&&e.pointerId===drag.id){e.stopPropagation();drag=null}};
  const tasto=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();chiudiDisponi(false)}};
  cont.addEventListener('pointerdown',giu,true);cont.addEventListener('pointermove',muovi,true);cont.addEventListener('pointerup',su,true);cont.addEventListener('pointercancel',su,true);
  addEventListener('keydown',tasto,true);
  bar.addEventListener('click',e=>{const a=e.target.closest('button')&&e.target.closest('button').dataset.a;
    if(a==='ok')chiudiDisponi(true);else if(a==='no')chiudiDisponi(false);
    else if(a==='reset'){pulisci(cont,tasti);const n2=misura(cont,tasti);Object.assign(nat,n2);pos={};for(const k in n2)pos[k]={...n2[k]};fabbrica=true;sel=null;metti(cont,tasti,pos,nat);aggiorna()}});
  ed={tipo,cont,tasti,bar,fine,vuoto,coperti,salva:()=>{if(fabbrica)delete dati[tipo];else dati[tipo]=Object.fromEntries(Object.entries(pos).map(([k,p])=>[k,{x:+p.x.toFixed(4),y:+p.y.toFixed(4),s:+(+p.s).toFixed(2)}]));scrivi()},
    via:()=>{cont.removeEventListener('pointerdown',giu,true);cont.removeEventListener('pointermove',muovi,true);cont.removeEventListener('pointerup',su,true);cont.removeEventListener('pointercancel',su,true);removeEventListener('keydown',tasto,true)}};
  aggiorna();bar.querySelector('button').focus({preventScroll:true});
}
/* salva: true tiene la nuova disposizione, false torna a quella di prima */
export function chiudiDisponi(salva){
  if(!ed)return;const e=ed;ed=null;
  if(salva)e.salva();
  e.via();e.bar.remove();e.tasti.forEach(b=>b.classList.remove('sel'));e.cont.classList.remove('disponi');
  e.coperti.forEach(o=>o.hidden=false);
  Disposizione.applica(e.tipo);
  if(e.vuoto){e.cont.classList.remove('solotasti');e.cont.hidden=true}
  e.fine&&e.fine();
}
