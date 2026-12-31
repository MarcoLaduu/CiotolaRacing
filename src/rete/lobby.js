/* Modalità online: ognuno gioca dal suo dispositivo. Chi crea la stanza fa da host e calcola la gara. */
import {CARS} from '../contenuti/auto.js';
import {Host,Ospite,nuovoCodice,rid} from './net.js';
import {Gara} from '../gara/gara.js';
import {Store} from '../contenuti/armi.js';
import {Musica} from '../audio/musica.js';
import {pistaDi,pistaSalvata,giriDi} from '../contenuti/pista.js';
import {MODI,modoSalvato,campo} from '../gara/sim.js';
import {SimRemota,istantanea,eventiImportanti,espandiInput} from './remota.js';

const $=id=>document.getElementById(id);
const scr=$('online');
const MAXP=10;
let ultP={},onBack=null,net=null,isHost=false,me=null,players=new Map(),lobbyData=null,inputs={},inGara=false,snapT=0,simR=null;

export function apriOnline(back){
  onBack=back;scr.hidden=false;$('onStart').hidden=false;$('onLobby').hidden=true;$('onErr').hidden=true;window.scrollTo(0,0);
  try{$('onName').value=localStorage.getItem('ciotola_nome')||Store.nome||''}catch(e){}
}
function err(t){const p=$('onErr');p.textContent=t;p.hidden=false}
function nome(){const n=$('onName').value.trim()||Store.nome||'Giocatore';try{localStorage.setItem('ciotola_nome',n)}catch(e){}return n.slice(0,20)}
const profilo=()=>({nome:nome(),arma:Store.online?Store.data.arma:'leggera',logged:Store.online});
function esci(){if(net){if(isHost)net.sendAll({t:'chiusa'});net.chiudi();net=null}inGara=false;scr.hidden=true;onBack&&onBack()}
$('onBack').addEventListener('click',esci);
$('onCpu').addEventListener('input',()=>{$('onCpuN').textContent=$('onCpu').value});

/* ---------- crea stanza (host) ---------- */
$('onCreate').addEventListener('click',async()=>{
  const b=$('onCreate');b.disabled=true;
  try{
    isHost=true;const code=nuovoCodice();net=new Host(code);me=net.me;players=new Map();inputs={};
    players.set(me,{id:me,ci:null,pronto:false,...profilo(),conn:'host'});
    net.on('entra',(id,info)=>{if(!players.has(id)&&players.size>=MAXP)return;const p=players.get(id)||{id,ci:null,pronto:false};Object.assign(p,{nome:(info.nome||'Giocatore').slice(0,20),arma:info.arma||'leggera',logged:!!info.logged,conn:'relay'});players.set(id,p);lobbyHost()});
    net.on('diretto',id=>{const p=players.get(id);if(p){p.conn='diretto';lobbyHost()}});
    net.on('esce',id=>{players.delete(id);delete inputs[id];const S=Gara.sim();if(inGara&&S){const c=S.car(id);if(c)c.human=false}lobbyHost()});
    net.on('msg',(id,o)=>msgHost(id,o));
    await net.apri();
    $('onCodeBig').textContent=code;$('onStat').textContent='Sei l\'host: passa il codice agli amici';
    $('onStart').hidden=true;$('onLobby').hidden=false;$('onHost').hidden=false;griglia();lobbyHost();
  }catch(e){err(e.message);if(net){net.chiudi();net=null}}
  b.disabled=false;
});
function msgHost(id,o){
  const p=players.get(id);if(!p)return;
  if(o.t==='in'){inputs[id]=espandiInput(o.i||[]);if(inputs[id].ult)ultP[id]=1;return}
  if(o.t==='profilo'){Object.assign(p,{nome:(o.nome||p.nome).slice(0,20),arma:o.arma||'leggera',logged:!!o.logged});lobbyHost();return}
  if(inGara)return;
  if(o.t==='pilota')scegli(p,o.ci|0);
  if(o.t==='pronto'){if(p.ci!==null)p.pronto=!!o.v;lobbyHost()}
}
function scegli(p,ci){if(ci>=0&&ci<CARS.length&&![...players.values()].some(q=>q!==p&&q.ci===ci)){p.ci=ci;p.pronto=false}lobbyHost()}
function lobbyHost(){
  lobbyData={players:[...players.values()].map(p=>({id:p.id,nome:p.nome,ci:p.ci,pronto:p.pronto})),inGara,pista:pistaSalvata(),modo:modoSalvato()};
  if(net)net.sendAll({t:'lobby',...lobbyData});renderLobby();
  const ps=[...players.values()],ok=ps.length>0&&ps.every(p=>p.ci!==null&&p.pronto);$('onGo').disabled=!ok;
  const max=MAXP-players.size;$('onCpu').max=Math.max(0,max);if(+$('onCpu').value>max)$('onCpu').value=max;$('onCpuN').textContent=$('onCpu').value;
}
$('onGo').addEventListener('click',()=>{
  const ps=[...players.values()],taken=new Set(ps.map(p=>p.ci));
  const free=CARS.map((_,i)=>i).filter(i=>!taken.has(i)).sort(()=>Math.random()-.5).slice(0,+$('onCpu').value);
  const racers=[...free.map((ci,i)=>({id:'cpu'+i,ci})),...ps.sort(()=>Math.random()-.5).map(p=>({id:p.id,ci:p.ci,human:true,arma:p.arma,nome:p.nome}))];
  partiHost(racers);
});
for(const e of['pista','modo'])document.addEventListener(e,()=>{if(net&&isHost&&!inGara)lobbyHost()});
function partiHost(racers){
  const pista=pistaSalvata(),modo=modoSalvato();
  inGara=true;inputs={};scr.hidden=true;lobbyHost();
  net.sendAll({t:'start',racers,pista,modo});
  Gara.avvia({racers,pista,modo,viewers:[{id:me,ctrl:'solo'}],saveFor:me,online:true,labels:{again:'Torna alla lobby',menu:'Torna alla lobby'},
    inputs:()=>{for(const id in ultP)if(inputs[id])inputs[id].ult=1;ultP={};return inputs},
    onTick:(S,dt)=>{const imp=eventiImportanti(S);if(imp.length)net.sendAll({t:'ev',ev:imp});
      snapT-=dt;if(snapT<=0){snapT=.05;net.sendAll(istantanea(S),true)}},
    onFine:(S,r)=>{net.sendAll(istantanea(S));net.sendAll({t:'fine'})},
    rifai:()=>tornaLobby(),
    onEsci:()=>tornaLobby(),
  });
}
function tornaLobby(){
  inGara=false;scr.hidden=false;for(const p of players.values())p.pronto=false;
  if(isHost){net.sendAll({t:'lobbyBack'});lobbyHost()}else renderLobby();
}

/* ---------- entra in una stanza (ospite) ---------- */
$('onJoin').addEventListener('click',async()=>{
  const code=$('onCode').value.trim().toUpperCase();if(!/^[A-Z]{4}$/.test(code)){err('Il codice è di 4 lettere');return}
  const b=$('onJoin');b.disabled=true;b.textContent='Mi collego…';
  try{
    isHost=false;me=(()=>{try{let v=sessionStorage.getItem('ciotola_on');if(!v){v='on-'+rid();sessionStorage.setItem('ciotola_on',v)}return v}catch(e){return'on-'+rid()}})();
    net=new Ospite(code,me);lobbyData=null;
    net.on('msg',(_f,o)=>msgOspite(o));
    net.on('diretto',()=>{$('onStat').textContent='Collegamento diretto con l\'host'});
    await net.entra(profilo());
    $('onCodeBig').textContent=code;$('onStat').textContent='In collegamento con l\'host…';
    $('onStart').hidden=true;$('onLobby').hidden=false;$('onHost').hidden=true;griglia();
    setTimeout(()=>{if(!lobbyData&&net&&!isHost){$('onStat').textContent='L\'host non risponde: controlla il codice'}},9000);
  }catch(e){err(e.message);if(net){net.chiudi();net=null}}
  b.disabled=false;b.textContent='Entra';
});
function msgOspite(o){
  if(o.t==='lobby'){lobbyData=o;renderLobby();if(!o.players.find(p=>p.id===me)&&net)net.invia({t:'profilo',...profilo()})}
  else if(o.t==='start')partiOspite(o.racers,o.pista,o.modo);
  else if(o.t==='s'){if(simR)simR.snap(o)}
  else if(o.t==='ev'){if(simR)simR.eventi(o.ev)}
  else if(o.t==='lobbyBack'){if(inGara){inGara=false;Gara.chiudi()}scr.hidden=false;renderLobby()}
  else if(o.t==='chiusa'){if(inGara)Gara.chiudi();esci();alert('L\'host ha chiuso la stanza')}
}
function partiOspite(racers,pista,modo){
  inGara=true;scr.hidden=true;
  simR=new SimRemota({racers,pista:pistaDi(pista).id,modo,me,invia:(o,v)=>net&&net.invia(o,v)});
  Gara.avvia({racers,sim:simR,viewers:[{id:me,ctrl:'solo'}],saveFor:me,online:true,labels:{again:'Torna alla lobby',menu:'Torna alla lobby'},
    rifai:()=>tornaLobby(),onEsci:()=>tornaLobby()});
}

/* ---------- lobby comune ---------- */
function griglia(){
  const g=$('onGrid');g.innerHTML='';
  CARS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';const im=document.createElement('img');im.className='px';im.src=c.face;im.alt='';const s=document.createElement('span');s.textContent=c.p;b.append(im,s);
    b.addEventListener('click',()=>{if(isHost)scegli(players.get(me),i);else if(net)net.invia({t:'pilota',ci:i})});g.append(b)});
}
$('onReady').addEventListener('click',()=>{const mine=lobbyData&&lobbyData.players.find(p=>p.id===me);if(!mine)return;
  if(isHost){const p=players.get(me);if(p.ci!==null)p.pronto=!p.pronto;lobbyHost()}else net.invia({t:'pronto',v:!mine.pronto})});
function renderLobby(){
  if(!lobbyData)return;const L=lobbyData,mine=L.players.find(p=>p.id===me);
  const inArena=campo(L.modo,'')!=='';
  if(L.pista)Musica.prepara(campo(L.modo,pistaDi(L.pista).id));
  $('onPista').textContent=inArena?'Arena: Colosseo · 3 minuti, vince chi distrugge di più':L.pista?'Pista: '+pistaDi(L.pista).nome+' · '+giriDi(L.pista)+' giri'+(Object.hasOwn(MODI,L.modo)&&MODI[L.modo].retro?' · in retromarcia':''):'';
  [...$('onGrid').children].forEach((b,i)=>{const chi=L.players.find(p=>p.ci===i);b.disabled=!!chi&&chi.id!==me;b.setAttribute('aria-pressed',!!mine&&mine.ci===i)});
  const r=$('onReady');r.disabled=!mine||mine.ci===null;r.textContent=mine&&mine.pronto?'Pronto ✓ (tocca per annullare)':'Pronto!';
  const ul=$('onList');ul.innerHTML='';
  for(const p of L.players){const li=document.createElement('li');const im=document.createElement('img');im.className='px';im.alt='';if(p.ci!==null)im.src=CARS[p.ci].face;
    const nm=document.createElement('div');nm.textContent=p.nome+(p.id===me?' (tu)':'')+(p.ci!==null?' · '+CARS[p.ci].p:'');const st=document.createElement('span');st.className='st'+(p.pronto?' ok':'');st.textContent=p.pronto?'Pronto':'…';li.append(im,nm,st);ul.append(li)}
}
