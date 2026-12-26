/* Scelta della pista: i pulsanti "PISTA: ..." aprono le schede dei tracciati. La scelta resta salvata sul dispositivo. */
import {PISTE,Pista,geometria,disegnaMini,pistaDi,pistaSalvata,salvaPista,giriDi} from '../contenuti/pista.js';
const ov=document.getElementById('pistaOv'),box=document.getElementById('piste');
let da=null;
const COL={tramonto:'#ffb38a',porto:'#7fd4ff',monte:'#9fd08a',canyon:'#ffc070'};
const carte=PISTE.map(p=>{
  const b=document.createElement('button');b.type='button';b.className='pista';b.dataset.id=p.id;b.style.setProperty('--pc',COL[p.id]);
  const c=document.createElement('canvas');c.width=260;c.height=190;disegnaMini(geometria(p.id),c.getContext('2d'),260,190,COL[p.id],9);
  const n=document.createElement('strong');n.textContent=p.nome;const t=document.createElement('span');t.className='ptipo';t.textContent=p.tipo+' · '+giriDi(p.id)+' giri';
  const d=document.createElement('span');d.className='pdesc';d.textContent=p.desc;b.append(c,n,t,d);
  b.addEventListener('click',()=>{salvaPista(p.id);Pista.usa(p.id);mostra();chiudi();document.dispatchEvent(new CustomEvent('pista'))});box.append(b);return b});
function mostra(){const id=pistaSalvata();document.querySelectorAll('.btnPista b').forEach(b=>b.textContent=pistaDi(id).breve);carte.forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))}
function apri(b){da=b;mostra();ov.hidden=false;carte.find(c=>c.dataset.id===pistaSalvata()).focus()}
function chiudi(){ov.hidden=true;if(da)da.focus();da=null}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.btnPista');if(b)apri(b)});
document.getElementById('pistaChiudi').addEventListener('click',chiudi);
ov.addEventListener('click',e=>{if(e.target===ov)chiudi()});
/* tastiera: frecce tra le schede, Esc chiude, Tab resta nel riquadro; in cattura, così il menu sotto non reagisce */
addEventListener('keydown',e=>{
  if(ov.hidden)return;const l=[...carte,document.getElementById('pistaChiudi')],i=l.indexOf(document.activeElement);
  const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1,Tab:e.shiftKey?-1:1}[e.key];
  if(d){l[(Math.max(0,i)+d+l.length)%l.length].focus();e.preventDefault()}else if(e.key==='Escape'){chiudi();e.preventDefault()}
  e.stopPropagation();
},true);
mostra();
