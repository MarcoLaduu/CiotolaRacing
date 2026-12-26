/* Pulsanti "COMPUTER: FACILE / NORMALE / CATTIVO": cambiano il livello del computer (salvato sul dispositivo) */
import {LIVELLI,livelloSalvato} from '../gara/sim.js';
const ORDINE=['facile','normale','cattivo'];
function mostra(){const l=livelloSalvato();document.querySelectorAll('.btnDiff').forEach(b=>{b.dataset.l=l;b.querySelector('b').textContent=LIVELLI[l].nome})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.btnDiff');if(!b)return;
  const l=ORDINE[(ORDINE.indexOf(livelloSalvato())+1)%ORDINE.length];try{localStorage.setItem('ciotola_diff',l)}catch(_){}mostra()});
mostra();
