/* Pulsanti "MODALITÀ: CORSA / RETROMARCIA / ARENA" e "COMPUTER: FACILE / NORMALE / CATTIVO": cambiano modalità di gara e livello del computer (salvati sul dispositivo) */
import {LIVELLI,livelloSalvato,MODI,modoSalvato,salvaModo} from '../gara/sim.js';
const ORDINE=['facile','normale','cattivo'];
function mostra(){const l=livelloSalvato();document.querySelectorAll('.btnDiff').forEach(b=>{b.dataset.l=l;b.querySelector('b').textContent=LIVELLI[l].nome});
  const m=modoSalvato();document.querySelectorAll('.btnModo b').forEach(b=>b.textContent=MODI[m].nome);
  document.querySelectorAll('.btnPista').forEach(b=>{b.disabled=!!MODI[m].arena;b.title=MODI[m].arena?"L'arena si gioca nel Colosseo":'Scegli la pista'})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.btnDiff');if(!b)return;
  const l=ORDINE[(ORDINE.indexOf(livelloSalvato())+1)%ORDINE.length];try{localStorage.setItem('ciotola_diff',l)}catch(_){}mostra()});
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('.btnModo'))return;
  const k=Object.keys(MODI);salvaModo(k[(k.indexOf(modoSalvato())+1)%k.length]);mostra();document.dispatchEvent(new CustomEvent('modo'))});
mostra();
