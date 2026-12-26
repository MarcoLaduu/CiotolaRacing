/* Garage: acquisto ed equipaggiamento delle armi */
import {ARMI,Store,icona} from '../contenuti/armi.js';

const $=id=>document.getElementById(id);
const scr=$('garage'),list=$('garmi');
let back=null;

list.innerHTML=ARMI.map(a=>`<article class="arma" data-id="${a.id}"><canvas class="px" width="32" height="20"></canvas><h3></h3><p></p><dl><dt>Danno</dt><dd class="dm"></dd><dt>Ricarica</dt><dd class="cd"></dd></dl><button class="go" type="button"></button></article>`).join('');
const cards=[...list.children];
cards.forEach((el,i)=>{const a=ARMI[i];icona(el.querySelector('canvas').getContext('2d'),a.id);
  el.querySelector('h3').textContent=a.n;
  el.querySelector('p').textContent=a.d;el.querySelector('.dm').textContent=a.dmg;el.querySelector('.cd').textContent=a.cd;
  el.querySelector('button').addEventListener('click',async e=>{const b=e.currentTarget,d=Store.data;b.disabled=true;try{if(d.owned.includes(a.id))await Store.equip(a.id);else await Store.buy(a.id)}catch(err){alertBox(err)}render()});
});

function render(){
  const d=Store.data;$('gcoins').textContent=d.monete;
  cards.forEach((el,i)=>{const a=ARMI[i],own=d.owned.includes(a.id),eq=d.arma===a.id,b=el.querySelector('button');
    el.classList.toggle('eq',eq);b.disabled=false;b.className='go'+(eq?' ok':own?' wh':'');
    if(own){b.textContent=eq?'EQUIPAGGIATA':'EQUIPAGGIA';if(eq)b.disabled=true}
    else{b.innerHTML='';const s=document.createElement('span');s.className='coin';b.append('COMPRA ',s,' '+a.p);if(d.monete<a.p)b.disabled=true}
  });
}
function alertBox(err){const p=$('gerr');p.textContent='Errore: '+(err&&err.message||err);p.hidden=false;setTimeout(()=>p.hidden=true,4000)}
Store.on(()=>{if(!scr.hidden)render()});
export function mostraGarage(onBack){back=onBack;Store.load();render();scr.hidden=false;window.scrollTo(0,0)}
$('gback').addEventListener('click',()=>{scr.hidden=true;back&&back()});
