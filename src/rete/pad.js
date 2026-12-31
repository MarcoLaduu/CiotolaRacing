/* Telefono come controller: entra nella stanza della TV, sceglie il pilota e guida */
import {CARS} from '../contenuti/auto.js';
import {Ospite,rid} from './net.js';
import {Store,icona} from '../contenuti/armi.js';
import {Account} from './online.js';
import {BONUS} from '../gara/sim.js';
import {Musica} from '../audio/musica.js';
import {apriDisponi,chiudiDisponi,Disposizione} from '../comandi/disponi.js';

const $=id=>document.getElementById(id);
const scr=$('pad'),S={join:$('padJoin'),lobby:$('padLobby'),ctrl:$('padCtrl'),fine:$('padFine')};
let os=null,onBack=null,mio=null,lobbyData=null,wake=null,sendT=0,last='';
const k={brk:0,hb:0,fire:0,left:0,right:0,ult:0};
const ME=(()=>{try{let v=sessionStorage.getItem('ciotola_pad');if(!v){v='pad-'+rid();sessionStorage.setItem('ciotola_pad',v)}return v}catch(e){return'pad-'+rid()}})();

function mostra(n){if(n!=='ctrl')chiudiDisponi(true);for(const x in S)S[x].hidden=x!==n;scr.hidden=false;if(n==='ctrl')Disposizione.applica('pad')}
export function apriPad(back,code){
  onBack=back;mostra('join');Musica.vai(null);
  try{$('padName').value=localStorage.getItem('ciotola_nome')||Store.nome||''}catch(e){}
  if(code)$('padCode').value=code.toUpperCase();
  aggiornaAcc();
}
function aggiornaAcc(){const a=$('padAcc');a.textContent=Account.user?'Collegato come '+(Store.nome||Account.user.email)+': userai la tua arma e le monete finiranno nel tuo profilo.':'Senza login giochi con la mitragliatrice di base e le monete non vengono salvate. Puoi accedere dal menu principale.';
  if(!$('padName').value&&Store.nome)$('padName').value=Store.nome}
Account.on(aggiornaAcc);Store.on(aggiornaAcc);
$('padBack').addEventListener('click',()=>{esci()});
function esci(){if(os){os.chiudi();os=null}scr.hidden=true;onBack&&onBack()}

$('padJoinBtn').addEventListener('click',async()=>{
  const code=$('padCode').value.trim().toUpperCase(),nome=$('padName').value.trim()||'Giocatore';
  if(!/^[A-Z]{4}$/.test(code)){err('Il codice è di 4 lettere');return}
  try{localStorage.setItem('ciotola_nome',nome)}catch(e){}
  const b=$('padJoinBtn');b.disabled=true;b.textContent='Mi collego…';
  try{
    os=new Ospite(code,ME);
    os.on('msg',(_f,o)=>msg(o));
    os.on('diretto',()=>{$('padConn').textContent='collegamento diretto'});
    mio={nome,arma:Store.online?Store.data.arma:'leggera',logged:Store.online};
    await os.entra(mio);
    $('padRoom').textContent='Stanza '+code;$('padConn').textContent='in collegamento…';
    mostra('lobby');griglia();
    setTimeout(()=>{if(!lobbyData)err('La TV non risponde: controlla il codice')},9000);
  }catch(e){err(e.message);if(os){os.chiudi();os=null}}
  b.disabled=false;b.textContent='Entra';
});
function err(t){const p=$('padErr');p.textContent=t;p.hidden=false;if(!S.join.hidden)return;mostra('join')}

/* scelta del pilota */
function griglia(){
  const g=$('padGrid');g.innerHTML='';
  CARS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';const im=document.createElement('img');im.className='px';im.src=c.face;im.alt='';const s=document.createElement('span');s.textContent=c.p;b.append(im,s);
    b.addEventListener('click',()=>os&&os.invia({t:'pilota',ci:i}));g.append(b)});
}
/* prova e sistema i tasti del controller prima della gara: si torna alla stanza con SALVA o ANNULLA */
$('padDisponi').addEventListener('click',()=>{mostra('ctrl');apriDisponi('pad',()=>{if(!S.ctrl.hidden&&!inGara)mostra('lobby')})});
$('padReady').addEventListener('click',()=>{const me=lobbyData&&lobbyData.players.find(p=>p.id===ME);if(me)os.invia({t:'pronto',v:!me.pronto})});
function renderLobby(){
  const L=lobbyData,me=L.players.find(p=>p.id===ME);
  [...$('padGrid').children].forEach((b,i)=>{const chi=L.players.find(p=>p.ci===i);b.disabled=!!chi&&chi.id!==ME;b.setAttribute('aria-pressed',!!me&&me.ci===i)});
  const r=$('padReady');r.disabled=!me||me.ci===null;r.textContent=me&&me.pronto?'Pronto ✓ (tocca per annullare)':'Pronto!';
  if(me&&me.ci!==null)document.documentElement.style.setProperty('--car',CARS[me.ci].ui);
  const ul=$('padList');ul.innerHTML='';
  for(const p of L.players){const li=document.createElement('li');const im=document.createElement('img');im.className='px';im.alt='';if(p.ci!==null)im.src=CARS[p.ci].face;
    const nm=document.createElement('div');nm.textContent=p.nome+(p.ci!==null?' · '+CARS[p.ci].p:'');const st=document.createElement('span');st.className='st'+(p.pronto?' ok':'');st.textContent=p.pronto?'Pronto':'…';li.append(im,nm,st);ul.append(li)}
}

/* messaggi dalla TV */
function msg(o){
  if(o.t==='lobby'){lobbyData=o;$('padErr').hidden=true;if(!S.join.hidden)mostra('lobby');renderLobby();
    if(!o.players.find(p=>p.id===ME)&&os)os.invia({t:'profilo',...mio})}
  else if(o.t==='via'){inGara=true;chiudiDisponi(true);const me=lobbyData&&lobbyData.players.find(p=>p.id===ME);if(me&&me.ci!==null){$('cFace').src=CARS[me.ci].face;$('cUltN').textContent=CARS[me.ci].u.toUpperCase()}mostra('ctrl');lockWake();avviso('Via in arrivo!',1500)}
  else if(o.t==='stato')stato(o);
  else if(o.t==='vibra'){try{navigator.vibrate&&navigator.vibrate(o.ms)}catch(e){}}
  else if(o.t==='fine'){inGara=false;fine(o)}
  else if(o.t==='lobbyBack'){inGara=false;mostra('lobby');relWake()}
  else if(o.t==='chiusa'){esci();alert('La TV ha chiuso la stanza')}
}
let icoFor=null,contro=false,inGara=false;
function stato(o){
  $('cPos').textContent=o.rank+'°/'+o.tot;$('cLap').textContent=o.kills!==undefined?o.kills+' uccisioni · '+(o.resta/60|0)+':'+String(o.resta%60).padStart(2,'0'):'Giro '+o.lap+'/'+o.laps;
  const hp=$('cHp');hp.style.width=Math.max(0,o.hp*100)+'%';hp.style.background=o.hp<.25?'#ff3b3b':o.hp<.5?'#ffb347':'#57d26b';
  $('cCoins').textContent=o.coins;
  if(icoFor!==o.arma){icona($('cIco').getContext('2d'),o.arma);icoFor=o.arma}$('cSec').style.width=(o.bar.v*100)+'%';$('cSec').style.background=o.bar.col;
  const u=$('cUlt'),p=o.ult||0;u.style.setProperty('--u',(p*100)+'%');if(u.classList.contains('pronta')!==(p>=1)){u.classList.toggle('pronta',p>=1);if(p>=1)try{navigator.vibrate&&navigator.vibrate([40,40,40])}catch(e){}}
  if(o.count>0)avviso(String(o.count),400);else if(o.dead)avviso('Sei saltato in aria!',500);
  else if(o.contro){avviso('⟲ CONTROMANO!',300);if(!contro)try{navigator.vibrate&&navigator.vibrate([60,60,60])}catch(e){}}
  contro=!!o.contro;
}
let avT=0;function avviso(t,ms){const m=$('cMsg');m.textContent=t;m.hidden=false;clearTimeout(avT);avT=setTimeout(()=>m.hidden=true,ms)}
async function fine(o){
  mostra('fine');relWake();const bonus=BONUS[o.rank-1]||3,tot=o.coins+bonus;
  $('fTitle').textContent=o.rank===1?'Hai vinto!':o.kills!==undefined?o.kills+' uccisioni: sei '+o.rank+'°':o.arr===false?'Gara finita: sei '+o.rank+'°':'Sei arrivato '+o.rank+'°';
  const p=$('fCoins');p.textContent='Monete: '+o.coins+' + '+bonus+' di piazzamento = '+tot;
  if(Store.online){try{await Store.add(tot);p.textContent+=' (totale '+Store.data.monete+', salvate)'}catch(e){p.textContent+=' (errore nel salvataggio)'}}
  else p.textContent+=' (non salvate: fai il login per tenerle)';
}

/* comandi */
function invia(force){if(!os)return;const auto=$('cAuto').checked;const i=[auto&&!k.brk?1:0,k.brk,k.right-k.left,k.hb,k.fire,k.ult,auto?1:0];const s=i.join();if(force||s!==last||sendT<=0){os.invia({t:'in',i},true);last=s;sendT=6}}
setInterval(()=>{if(!S.ctrl.hidden){sendT--;invia(false)}},33);
document.querySelectorAll('.cb').forEach(b=>{const n=b.dataset.k;
  const on=e=>{e.preventDefault();k[n]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}invia(true)},off=()=>{k[n]=0;b.classList.remove('on');invia(true)};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)});
async function lockWake(){try{wake=await navigator.wakeLock.request('screen')}catch(e){}}
function relWake(){try{wake&&wake.release()}catch(e){}wake=null}
