/* Modalità TV: la TV apre la stanza e disegna la gara a schermo diviso; i telefoni fanno da controller */
import {CARS} from '../contenuti/auto.js';
import {Host,nuovoCodice} from './net.js';
import {Gara,armaBar} from '../gara/gara.js';

const $=id=>document.getElementById(id);
const scr=$('tv');
let ultP={},host=null,players=new Map(),inputs={},onBack=null,inGara=false,tickT=0,ultimo=null;
const MAXP=10;

export async function apriTV(back){
  onBack=back;scr.hidden=false;window.scrollTo(0,0);
  players=new Map();inputs={};inGara=false;
  const code=nuovoCodice();$('tvCode').textContent=code;
  const base=location.origin+location.pathname;$('tvUrl').textContent=base.replace(/^https?:\/\//,'').replace(/\/$/,'');
  $('tvStat').textContent='Apertura stanza…';render();
  host=new Host(code);
  host.on('entra',(id,info)=>{if(!players.has(id)&&players.size>=MAXP)return;const p=players.get(id)||{id,ci:null,pronto:false};Object.assign(p,{nome:(info.nome||'Giocatore').slice(0,20),arma:info.arma||'leggera',logged:!!info.logged,conn:'relay'});players.set(id,p);render();lobby()});
  host.on('diretto',id=>{const p=players.get(id);if(p){p.conn='diretto';render()}});
  host.on('esce',id=>{players.delete(id);delete inputs[id];render();lobby()});
  host.on('msg',(id,o)=>msg(id,o));
  try{await host.apri();$('tvStat').textContent='Stanza aperta: in attesa dei telefoni'}
  catch(e){$('tvStat').textContent='Errore: '+e.message}
}
function chiudi(){if(host){host.sendAll({t:'chiusa'});host.chiudi();host=null}scr.hidden=true;onBack&&onBack()}
$('tvClose').addEventListener('click',chiudi);
$('tvCpu').addEventListener('input',()=>{$('tvCpuN').textContent=$('tvCpu').value});

function msg(id,o){
  const p=players.get(id);if(!p)return;
  if(o.t==='in'){const i=o.i||[];inputs[id]={thr:i[0]?1:0,brk:i[1]?1:0,steer:Math.max(-1,Math.min(1,+i[2]||0)),hb:i[3]?1:0,fire:i[4]?1:0,ult:i[5]?1:0,auto:i[6]?1:0};if(i[5])ultP[id]=1;return}
  if(o.t==='profilo'){Object.assign(p,{nome:(o.nome||p.nome).slice(0,20),arma:o.arma||'leggera',logged:!!o.logged});render();lobby();return}
  if(inGara)return;
  if(o.t==='pilota'){const ci=o.ci|0;if(ci>=0&&ci<CARS.length&&![...players.values()].some(q=>q!==p&&q.ci===ci)){p.ci=ci;p.pronto=false}render();lobby()}
  if(o.t==='pronto'){if(p.ci!==null)p.pronto=!!o.v;render();lobby()}
}
function lobby(){if(!host)return;host.sendAll({t:'lobby',code:host.code,inGara,players:[...players.values()].map(p=>({id:p.id,nome:p.nome,ci:p.ci,pronto:p.pronto}))})}
function pronti(){const ps=[...players.values()];return ps.length>0&&ps.every(p=>p.ci!==null&&p.pronto)}
function render(){
  const ul=$('tvList');ul.innerHTML='';
  if(!players.size){const li=document.createElement('li');li.textContent='Nessuno ancora…';li.style.display='block';ul.append(li)}
  for(const p of players.values()){const li=document.createElement('li');
    const im=document.createElement('img');im.className='px';im.alt='';if(p.ci!==null)im.src=CARS[p.ci].face;
    const nm=document.createElement('div');nm.textContent=p.nome+(p.ci!==null?' · '+CARS[p.ci].p:' · sceglie il pilota…');
    const st=document.createElement('span');st.className='st'+(p.pronto?' ok':'');st.textContent=(p.pronto?'Pronto':'…')+(p.conn==='diretto'?'':' ·relay');
    li.append(im,nm,st);ul.append(li)}
  const max=MAXP-players.size;$('tvCpu').max=Math.max(0,max);if(+$('tvCpu').value>max)$('tvCpu').value=max;$('tvCpuN').textContent=$('tvCpu').value;
  $('tvGo').disabled=!pronti();
}
$('tvGo').addEventListener('click',()=>{if(pronti())via()});

function via(){
  const ps=[...players.values()],taken=new Set(ps.map(p=>p.ci));
  const free=CARS.map((_,i)=>i).filter(i=>!taken.has(i)).sort(()=>Math.random()-.5).slice(0,+$('tvCpu').value);
  const racers=[...free.map((ci,i)=>({id:'cpu'+i,ci})),...ps.sort(()=>Math.random()-.5).map(p=>({id:p.id,ci:p.ci,human:true,arma:p.arma,nome:p.nome}))];
  ultimo={racers,viewers:ps.map(p=>({id:p.id}))};parti();
}
function parti(){
  inGara=true;inputs={};scr.hidden=true;lobby();
  host.sendAll({t:'via'});
  Gara.avvia({racers:ultimo.racers.map(r=>({...r})),viewers:ultimo.viewers,tv:true,saveFor:null,
    inputs:()=>{for(const id in ultP)if(inputs[id])inputs[id].ult=1;ultP={};return inputs},
    onTick:(S,dt)=>{tickT-=dt;
      for(const e of S.ev){const t=e.e==='hit'?e.id:e.e==='boom'?e.v:e.e==='flat'?e.id:null;if(t&&players.has(t))host.send(t,{t:'vibra',ms:e.e==='boom'?350:e.e==='flat'?150:Math.min(80,20+(e.d|0)*4)},true)}
      if(tickT>0)return;tickT=.1;
      for(const c of S.cars){if(!players.has(c.id))continue;
        host.send(c.id,{t:'stato',rank:c.rank,tot:S.cars.length,lap:Math.min(S.laps,c.lap+1),laps:S.laps,kills:S.arena?c.kills:undefined,resta:S.arena?Math.ceil(S.resta()):undefined,hp:c.hp/c.hpMax,arma:c.arma,bar:armaBar(c),coins:c.coins,ult:Math.round(c.ult*100)/100,dead:c.dead,done:c.done,contro:c.contro,ui:c.k.ui,count:S.state==='count'?Math.ceil(S.countT-.6):0},true)}},
    onFine:(S,r)=>{r.forEach((c,i)=>{if(players.has(c.id))host.send(c.id,{t:'fine',rank:i+1,tot:r.length,coins:c.coins,nome:c.nome,arr:c.done,kills:S.arena?c.kills:undefined})})},
    rifai:()=>parti(),
    onEsci:()=>{inGara=false;scr.hidden=false;for(const p of players.values())p.pronto=false;render();lobby();host.sendAll({t:'lobbyBack'})},
  });
}
