import {Musica} from '../audio/musica.js';
import {P,pat,car,CARS} from '../contenuti/auto.js';
import {Gara} from '../gara/gara.js';
import {Store} from '../contenuti/armi.js';
import {Account} from '../rete/online.js';
import {apriTV} from '../rete/tv.js';
import {apriPad} from '../rete/pad.js';
import {apriOnline} from '../rete/lobby.js';
import {mostraGarage} from './garage.js';
import {Sfondo} from './home.js';
import {ARMA,icona} from '../contenuti/armi.js';

/* Menu di scelta del pilota */
{
function heart(c,x,y,col){pat(c,x,y,['.r.r.','rrrrr','.rrr.','..r..'],{r:col})}
const menu=document.getElementById('menu');
let due=null; // pilota del giocatore 1 quando si gioca in 2
const grid=document.getElementById('grid');
grid.innerHTML=CARS.map(()=>`<button class="slot" type="button" aria-pressed="false"><img class="px" alt=""><span></span></button>`).join('');
const slots=[...grid.children];
slots.forEach((s,i)=>{s.querySelector('span').textContent=CARS[i].p;s.querySelector('img').src=CARS[i].face;s.addEventListener('click',()=>pick(i))});

const sc=document.getElementById('stage').getContext('2d');
let cur=0,t=0;
try{const s=+localStorage.getItem('ciotola_pilota');if(s>=0&&s<CARS.length)cur=s}catch(e){}
const LBL=[['Velocità','v'],['Accelerazione','a'],['Manovrabilità','m'],['Resistenza','r']];

/* descrizione della mossa su schermi bassi: riquadro scorrevole, sfumato in fondo finché c'è altro testo da leggere */
const udesc=document.getElementById('udesc');
function altroTesto(){udesc.classList.toggle('piu',udesc.scrollTop+udesc.clientHeight<udesc.scrollHeight-2)}
udesc.addEventListener('scroll',altroTesto,{passive:true});addEventListener('resize',altroTesto);
function pick(i){
  cur=(i+CARS.length)%CARS.length;const k=CARS[cur];
  document.documentElement.style.setProperty('--car',k.ui);
  slots.forEach((s,j)=>s.setAttribute('aria-pressed',j===cur));
  document.getElementById('num').textContent=String(cur+1).padStart(2,'0')+'/'+CARS.length;
  document.getElementById('pname').textContent=k.p;
  document.getElementById('cname').textContent=k.v.n;
  const f=document.getElementById('face');f.src=k.face;f.alt='Ritratto pixelato di '+k.p;
  document.getElementById('uname').textContent=k.u;
  {const d=document.getElementById('udesc');d.textContent=k.ud;d.scrollTop=0;altroTesto()}
  document.getElementById('go').textContent=(due!==null)?'CORRI IN 2':'CORRI CON '+k.p.toUpperCase();
  document.getElementById('stats').innerHTML=LBL.map(([lab,key])=>key==='v'
    ?`<div class="stat"><span>${lab}</span><span class="fixed">uguale per tutti</span></div>`
    :`<div class="stat"><span>${lab}</span><div class="bar">${[1,2,3,4,5].map(n=>`<i class="${n<=k[key]?'on':''}"></i>`).join('')}</div></div>`).join('');
}
function road(c,W,H,t,curb){
  P(c,0,0,W,H,'#3a3944');
  if(curb){const off=(t*2)%8;for(let y=-8+off;y<H;y+=8){P(c,0,y,4,4,'#d62828');P(c,0,y+4,4,4,'#eee');P(c,W-4,y,4,4,'#d62828');P(c,W-4,y+4,4,4,'#eee')}}
  const off=(t*2)%14;for(let y=-14+off;y<H;y+=14){P(c,curb?13:1,y,1,7,'rgba(232,228,208,.4)');P(c,curb?W-14:W-2,y,1,7,'rgba(232,228,208,.4)')}
}
function drawCar(c,k,t,ox,oy){
  const bob=(t>>1)%2;
  c.save();c.translate(ox+2,oy+2+bob);c.globalAlpha=.3;c.filter='brightness(0)';car(c,{...k.v,deco:[]},t);c.restore();
  c.save();c.translate(ox,oy+bob);car(c,k.v,t);c.restore();
  if(k.fx==='smoke')for(let n=0;n<3;n++){const p=(t+n*7)%21,s=2+(p>>3);c.fillStyle=`rgba(190,215,180,${.7-p/30})`;c.fillRect(ox+19+((n%2)?-3:3),oy+70+p*.4,s,s)}
  if(k.fx==='steam')for(let n=0;n<4;n++){const f=((t*.6+n*7)%28)/28;c.fillStyle='rgba(255,255,255,'+(.55*(1-f)).toFixed(2)+')';c.fillRect(ox+16+n*3+Math.round(Math.sin(t*.2+n)*2),oy+8-Math.round(f*26),3,3)}
  if(k.fx==='sparks'&&(t>>1)%5<2)for(let n=0;n<3;n++){const a=(t*1.7+n*2.1),r=14+((t+n*5)%9);c.fillStyle=n%2?'#ffd60a':'#9fe8ff';c.fillRect(ox+20+Math.cos(a)*r|0,oy+40+Math.sin(a)*r*1.6|0,2,2)}
  if(k.fx==='hearts')for(let n=0;n<2;n++){const p=(t+n*10)%20;c.globalAlpha=1-p/20;heart(c,ox+17+(n?4:-3),oy+70+p*.3,'#ff8fab');c.globalAlpha=1}
}
function frame(){
  road(sc,80,80,t,1);drawCar(sc,CARS[cur],t,20,2);
  t++;
}
let last=0;
function loop(ts){if(!menu.hidden&&ts-last>85){frame();last=ts}requestAnimationFrame(loop)}
pick(cur);frame();requestAnimationFrame(loop);

const step=document.createElement('p');step.className='who-step';step.hidden=true;document.querySelector('.card').prepend(step);
function start(){
  if(due!==null){if(cur===due)return;const p1=due,p2=cur;due=null;aggiornaDue();menu.hidden=true;avviaDue(p1,p2);return}
  try{localStorage.setItem('ciotola_pilota',cur)}catch(e){}menu.hidden=true;Gara.avviaSolo(cur)}
function aggiornaDue(){step.hidden=due===null;step.textContent=due!==null?'Giocatore 2: scegli il tuo pilota (G1 = '+CARS[due].p+')':'';
  slots.forEach((s,j)=>s.classList.toggle('taken',j===due));document.getElementById('go2').textContent=due!==null?'ANNULLA':'2 GIOCATORI';
  document.getElementById('go').textContent=due!==null?'CORRI IN 2':'CORRI CON '+CARS[cur].p.toUpperCase()}
function avviaDue(p1,p2){
  const d=Store.data,others=CARS.map((_,i)=>i).filter(i=>i!==p1&&i!==p2).sort(()=>Math.random()-.5).slice(0,4);
  const racers=[...others.map((o,i)=>({id:'cpu'+i,ci:o})),{id:'p2',ci:p2,human:true,nome:CARS[p2].p+' (G2)'},{id:'p1',ci:p1,human:true,arma:d.arma,nome:CARS[p1].p+' (G1)'}];
  Gara.avvia({racers,viewers:[{id:'p1',ctrl:'p1'},{id:'p2',ctrl:'p2'}],saveFor:'p1',rifai:()=>avviaDue(p1,p2)});
}
document.getElementById('go2').addEventListener('click',()=>{if(due!==null)due=null;else{due=cur;pick(cur+1)}aggiornaDue()});
addEventListener('keydown',e=>{
  if(menu.hidden)return;
  const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:5,ArrowUp:-5}[e.key];
  if(d){pick(cur+d);e.preventDefault()}
  else if(e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start()}
});
document.getElementById('go').addEventListener('click',start);
/* navigazione tra le schermate */
const home=document.getElementById('home');
function vai(n){Musica.vai('menu');home.hidden=n!=='home';menu.hidden=n!=='menu';Sfondo.modo(n==='home'?'titolo':'velo');window.scrollTo(0,0)}
const mostraMenu=()=>vai('menu'),mostraHome=()=>vai('home');
const nascondi=()=>{home.hidden=true;menu.hidden=true;Sfondo.modo('velo')};
Gara.onEsci=(dest)=>{Sfondo.modo('velo');if(dest==='garage')mostraGarage(mostraMenu);else mostraMenu()};
document.getElementById('toGarage').addEventListener('click',()=>{nascondi();mostraGarage(mostraMenu)});
document.getElementById('mBack').addEventListener('click',mostraHome);
document.getElementById('hSolo').addEventListener('click',mostraMenu);
document.getElementById('hOnline').addEventListener('click',()=>{nascondi();apriOnline(mostraHome)});
document.getElementById('hTV').addEventListener('click',()=>{nascondi();apriTV(mostraHome)});
document.getElementById('hGarage').addEventListener('click',()=>{nascondi();mostraGarage(mostraHome)});
document.getElementById('hPad').addEventListener('click',()=>{nascondi();apriPad(mostraHome)});
addEventListener('keydown',e=>{if(!home.hidden&&e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();mostraMenu()}});
/* arma equipaggiata e monete */
function aggiornaArma(){const a=ARMA[Store.data.arma]||ARMA.leggera;icona(document.getElementById('armaIco').getContext('2d'),a.id);document.getElementById('armaNome').textContent=a.n;
  document.getElementById('mcoins').textContent=Store.data.monete;document.getElementById('hcoinsTot').textContent=Store.data.monete}
Store.on(aggiornaArma);aggiornaArma();
{const q=new URLSearchParams(location.search).get('pad');if(q!==null){nascondi();apriPad(mostraHome,q)}}
}

/* pulsante di accesso con Google / profilo */
{
const boxes=[document.getElementById('acct0'),document.getElementById('acct1'),document.getElementById('acct2')];
function render(){
  for(const el of boxes){el.innerHTML='';
    if(Account.user){const nm=document.createElement('button');nm.type='button';nm.className='nm';nm.title='Cambia nome';nm.textContent=(Store.nome||Account.user.email||'Profilo')+' ✎';nm.addEventListener('click',apriNome);
      const out=document.createElement('button');out.className='go wh';out.type='button';out.textContent='ESCI';out.addEventListener('click',()=>Account.logout());
      const sync=document.createElement('span');sync.className='help';sync.textContent=Account.profilo?'online':Account.giu?'server non raggiungibile':'…';el.append(nm,sync,out)}
    else{const b=document.createElement('button');b.className='go';b.type='button';const g=document.createElement('span');g.className='g';b.append(g,' ACCEDI');b.title='Accedi con Google';
      b.addEventListener('click',()=>{b.disabled=true;Account.login().catch(e=>{b.disabled=false;alert('Accesso non riuscito. '+e.message)})});el.append(b)}}
}
Account.on(render);Store.on(render);
/* cambio del nome del profilo */
const ov=document.getElementById('nomeOv'),inp=document.getElementById('nomeIn'),err=document.getElementById('nomeErr'),ok=document.getElementById('nomeSalva');
function apriNome(){inp.value=Store.nome||'';err.hidden=true;ov.hidden=false;setTimeout(()=>{inp.focus();inp.select()},50)}
document.getElementById('nomeAnnulla').addEventListener('click',()=>{ov.hidden=true});
ov.addEventListener('click',e=>{if(e.target===ov)ov.hidden=true});
document.getElementById('nomeForm').addEventListener('submit',async e=>{
  e.preventDefault();const n=inp.value.trim();
  if(n.length<2){err.textContent='Il nome deve avere almeno 2 lettere.';err.hidden=false;return}
  ok.disabled=true;ok.textContent='…';
  try{const p=await Account.rpc('cambia_nome',{n});try{localStorage.setItem('ciotola_nome',p.nome)}catch(_){}Account.profilo=p;Account.notify();ov.hidden=true}
  catch(x){err.textContent='Non sono riuscito a salvare il nome: riprova.';err.hidden=false}
  finally{ok.disabled=false;ok.textContent='SALVA'}
});
}
