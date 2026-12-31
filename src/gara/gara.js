/* Grafica della gara con Phaser 4: disegna lo stato della simulazione, una telecamera (e un'interfaccia) per ogni giocatore sullo schermo */
import Phaser from 'phaser';
import {car,CARS} from '../contenuti/auto.js';
import {Pista as T,disegnaMini,pistaDi,pistaSalvata} from '../contenuti/pista.js';
import {ARMI_ARENA,TRAPPOLE,statoTrappola} from '../contenuti/arena.js';
import {Store,icona} from '../contenuti/armi.js';
import {Musica} from '../audio/musica.js';
import {Sim,CD,BONUS,NOINPUT,MOSSE,livelloSalvato,modoSalvato,campo,MAXS,DRIFT} from './sim.js';
import {Suoni} from '../audio/suoni.js';
import {Controller} from '../comandi/controller.js';
import {Tasti} from '../comandi/tasti.js';
import {Disposizione} from '../comandi/disponi.js';
/* quale controller guida quale schermo: il primo fa G1 (o il giocatore da solo), il secondo G2 */
const PAD={solo:0,p1:0,p2:1};

const $=id=>document.getElementById(id);
const play=$('play'),hudsEl=$('huds');
const DEG=180/Math.PI;
let game=null,scena=null,cfg=null,mondo=null;
/* se il dispositivo non regge, la gara toglie da sola gli effetti più pesanti e resta così fino al ricaricamento */
let leggera=false;
/* nei menu il motore grafico dorme: niente disegni nascosti che scaldano il telefono */
const dormi=()=>{if(scena)scena.scene.pause();if(game)game.loop.sleep()};
/* l'arena non è una pista: usciti dalla partita, i menu tornano a mostrare quella scelta */
const lasciaCampo=()=>{if(T.geo.arena)T.usa(pistaSalvata())};
const api={avvia,avviaSolo,onEsci:null,sim:()=>scena&&scena.sim,chiudi(){lasciaCampo();Suoni.reset();Musica.vai('menu');dormi();play.hidden=true;hudsEl.innerHTML='';mostra('endOv',false);mostra('pauseOv',false)}};

/* ---------- comandi da tastiera e touch ---------- */
/* i tasti di ogni schema (da solo, G1, G2) li sceglie il giocatore nella schermata COMANDI: vedi tasti.js */
const pad=()=>({up:0,down:0,left:0,right:0,hb:0,fire:0,alt:0,ult:0});
const keys={solo:pad(),p1:pad(),p2:pad()};
/* sul telefono l'acceleratore è automatico (si spegne dalla pausa): tu sterzi, freni e spari */
const TOUCH=matchMedia('(pointer:coarse)').matches;
let gasAuto=(()=>{try{return localStorage.getItem('ciotola_gasauto')!=='0'}catch(e){return true}})();
function mostraGas(){document.body.classList.toggle('gasauto',TOUCH&&gasAuto);document.querySelectorAll('.btnAuto').forEach(b=>b.textContent='GAS AUTOMATICO: '+(gasAuto?'SÌ':'NO'))}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.btnAuto')){gasAuto=!gasAuto;try{localStorage.setItem('ciotola_gasauto',gasAuto?'1':'0')}catch(_){}mostraGas()}});
mostraGas();
const toInput=k=>{const u=k.ult||k.ultP;k.ultP=0;const auto=TOUCH&&gasAuto&&k===keys.solo;return{thr:auto?(k.down?0:1):k.up,brk:k.down,steer:k.right-k.left,hb:k.hb,fire:k.fire,alt:k.alt,ult:u,auto:auto?1:0}};
function onKey(e,v){if(play.hidden)return;let used=false;const M=Tasti.mappa();for(const s in M){const a=M[s][e.code];if(a){keys[s][a]=v;if(a==='ult'&&v)keys[s].ultP=1;used=true}}if(used)e.preventDefault()}
addEventListener('keydown',e=>{onKey(e,1);if(!play.hidden&&(e.code==='Escape'||e.code==='KeyP'))scena&&scena.togglePause()});
addEventListener('keyup',e=>onKey(e,0));
document.querySelectorAll('.touch button').forEach(b=>{
  const k=b.dataset.k,on=e=>{e.preventDefault();keys.solo[k]=1;if(k==='ult')keys.solo.ultP=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}},off=()=>{keys.solo[k]=0;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
});
$('pauseBtn').addEventListener('click',()=>scena&&scena.togglePause());
$('resume').addEventListener('click',()=>scena&&scena.togglePause());
/* riquadri sopra la gara (pausa, risultati): all'apertura il primo tasto è già selezionato,
   Tab gira solo dentro il riquadro, alla chiusura la selezione si toglie (Spazio è la derapata) */
const MODALI=['pauseOv','endOv'];
function mostra(id,on){const ov=$(id);ov.hidden=!on;
  if(on){const b=ov.querySelector('button:not([hidden])');if(b)b.focus({preventScroll:true})}
  else if(ov.contains(document.activeElement))document.activeElement.blur()}
addEventListener('keydown',e=>{if(e.key!=='Tab')return;const ov=MODALI.map($).find(o=>!o.hidden&&!play.hidden);if(!ov)return;
  const bs=[...ov.querySelectorAll('button')].filter(b=>!b.hidden&&!b.disabled&&b.offsetParent);if(!bs.length)return;
  const i=bs.indexOf(document.activeElement),n=e.shiftKey?(i<=0?bs.length-1:i-1):(i<0||i===bs.length-1?0:i+1);e.preventDefault();bs[n].focus()});
/* "riduci movimento" del sistema: niente scossa e niente zoom con la velocità */
const MOTO=matchMedia('(prefers-reduced-motion: reduce)');
function esci(dest){lasciaCampo();Suoni.reset();Musica.vai('menu');dormi();play.hidden=true;hudsEl.innerHTML='';if(cfg&&cfg.onEsci)cfg.onEsci(dest);else api.onEsci&&api.onEsci(dest)}
$('quit').addEventListener('click',()=>esci());$('toMenu').addEventListener('click',()=>esci());$('endGarage').addEventListener('click',()=>esci('garage'));
$('again').addEventListener('click',()=>cfg.rifai());

/* cfg: {racers:[{id,ci,human,arma,nome}], viewers:[{id,ctrl}], saveFor, rifai} */
function avvia(c){
  cfg=c;play.hidden=false;Disposizione.applica('gara');{const p=(c.sim&&c.sim.pista)||campo(c.modo||modoSalvato(),c.pista||pistaSalvata());Musica.prepara(p);Musica.vai(p)}
  for(const s in keys)Object.assign(keys[s],pad());
  mostra('endOv',false);mostra('pauseOv',false);$('count').textContent='';
  play.classList.toggle('multi',c.viewers.length>1);play.classList.toggle('tv',!!c.tv);
  $('endGarage').hidden=!!(c.tv||c.online);const L=c.labels||(c.tv?{again:'Rivincita',menu:'Torna alla lobby'}:{again:'Rigioca',menu:'Cambia pilota'});$('toMenu').textContent=L.menu;$('again').textContent=L.again;$('quit').textContent=c.online?'Torna alla lobby':'Esci al menu';
  if(!game){
    game=new Phaser.Game({type:Phaser.AUTO,parent:'gioco',pixelArt:true,backgroundColor:'#16131f',
      scale:{mode:Phaser.Scale.RESIZE,width:innerWidth,height:innerHeight},scene:[Scena],banner:false});
  }else{game.loop.wake();scena.scene.restart()}
}
/* gara da solo contro il computer */
function avviaSolo(ci,ncpu=5){
  const d=Store.data;
  const others=CARS.map((_,i)=>i).filter(i=>i!==ci).sort(()=>Math.random()-.5).slice(0,ncpu);
  const racers=[...others.map((o,i)=>({id:'cpu'+i,ci:o})),{id:'p1',ci,human:true,arma:d.arma}];
  avvia({racers,viewers:[{id:'p1',ctrl:'solo'}],saveFor:'p1',rifai:()=>avviaSolo(ci,ncpu)});
}

/* ---------- texture generate al volo ---------- */
function canvasTex(scene,key,w,h,draw){if(scene.textures.exists(key))scene.textures.remove(key);const t=scene.textures.createCanvas(key,w,h);draw(t.context,w,h);t.refresh();return t}
function makeTextures(s){
  const tela=T.canvas;
  if(mondo!==tela){if(s.textures.exists('mondo'))s.textures.remove('mondo');if(mondo)mondo.width=mondo.height=0;mondo=tela;tela.inUso=true;s.textures.addCanvas('mondo',tela)}
  canvasTex(s,'mirino',22,22,(c)=>{for(const[col,o]of[['#000',1],['#fff',0]]){c.fillStyle=col;for(let i=0;i<6;i++)for(const[x,y]of[[i,i],[19-i,i],[i,19-i],[19-i,19-i]])c.fillRect(x+o,y+o,2,2)}});
  if(T.tema.pioggia){canvasTex(s,'pioggia',256,256,(c)=>{for(let i=0;i<70;i++){const x=Math.random()*256,y=Math.random()*256,l=12+Math.random()*16;c.strokeStyle='rgba(205,225,245,'+(.16+Math.random()*.26)+')';c.lineWidth=1;for(const[ox,oy]of[[0,0],[256,0],[0,-256],[256,-256]]){c.beginPath();c.moveTo(x+ox,y+oy);c.lineTo(x-l*.22+ox,y+l+oy);c.stroke()}}});
    canvasTex(s,'goccia',12,12,(c)=>{c.strokeStyle='#fff';c.beginPath();c.arc(6,6,4.5,0,7);c.stroke()})}
  canvasTex(s,'px',2,2,(c)=>{c.fillStyle='#fff';c.fillRect(0,0,2,2)});
  canvasTex(s,'fumo',12,12,(c)=>{c.fillStyle='#fff';c.fillRect(3,0,6,12);c.fillRect(0,3,12,6);c.fillRect(1,1,10,10)});
  canvasTex(s,'cuore',5,4,(c)=>{c.fillStyle='#fff';c.fillRect(1,0,1,1);c.fillRect(3,0,1,1);c.fillRect(0,1,5,1);c.fillRect(1,2,3,1);c.fillRect(2,3,1,1)});
  canvasTex(s,'segno',4,4,(c)=>{c.fillStyle='rgba(18,14,22,.30)';c.fillRect(0,0,4,4)});
  canvasTex(s,'glow',64,64,(c)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});
  canvasTex(s,'cono',140,90,(c)=>{const g=c.createLinearGradient(0,0,140,0);g.addColorStop(0,'rgba(255,240,190,.55)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,40);c.lineTo(140,0);c.lineTo(140,90);c.lineTo(0,50);c.fill()});
  canvasTex(s,'proiettile',3,10,(c)=>{c.fillStyle='#fff8c0';c.fillRect(0,0,3,10);c.fillStyle='#ffd23f';c.fillRect(0,6,3,4)});
  canvasTex(s,'moneta',9,9,(c)=>{c.fillStyle='#000';c.fillRect(2,0,5,9);c.fillRect(0,2,9,5);c.fillRect(1,1,7,7);c.fillStyle='#ffd23f';c.fillRect(2,1,5,7);c.fillRect(1,2,7,5);c.fillStyle='#c98a1a';c.fillRect(6,2,1,5);c.fillRect(2,7,5,1);c.fillStyle='#fff3b0';c.fillRect(2,2,2,1);c.fillRect(2,2,1,2);c.fillStyle='#c98a1a';c.fillRect(4,3,1,3)});
  canvasTex(s,'anello',64,64,(c)=>{c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(32,32,28,0,7);c.stroke()});
  canvasTex(s,'bruciatura',40,40,(c)=>{const g=c.createRadialGradient(20,20,0,20,20,20);g.addColorStop(0,'rgba(15,10,12,.65)');g.addColorStop(.6,'rgba(25,18,20,.35)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,40,40)});
  canvasTex(s,'mina',12,12,(c)=>{c.fillStyle='#111';c.fillRect(2,0,8,12);c.fillRect(0,2,12,8);c.fillRect(1,1,10,10);c.fillStyle='#3a3a40';c.fillRect(2,2,8,8);c.fillStyle='#55555d';c.fillRect(2,2,4,2)});
  if(T.geo.arena)canvasTex(s,'lama',56,56,(c)=>{c.translate(28,28);c.fillStyle='#2b2b30';c.beginPath();for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=i%2?20:28;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.fill();c.fillStyle='#c9d1d9';c.beginPath();for(let i=0;i<24;i++){const a=i/24*Math.PI*2,r=i%2?18:25;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.fill();c.fillStyle='#8d99ae';c.fillRect(-16,-2,32,4);c.fillRect(-2,-16,4,32);c.fillStyle='#d62828';c.fillRect(-5,-5,10,10)});
  canvasTex(s,'luce',4,4,(c)=>{c.fillStyle='#ff3030';c.fillRect(0,0,4,4);c.fillStyle='#ffb0b0';c.fillRect(1,1,2,2)});
  canvasTex(s,'chiodi',64,10,(c)=>{c.fillStyle='#2b2b30';c.fillRect(0,6,64,4);for(let x=1;x<64;x+=6){c.fillStyle='#8d99ae';c.fillRect(x,3,4,3);c.fillStyle='#dfe4ea';c.fillRect(x+1,0,2,6)}});
  canvasTex(s,'bottiglia',6,12,(c)=>{c.fillStyle='#e9e2cf';c.fillRect(2,0,2,3);c.fillStyle='#2d6a4f';c.fillRect(1,3,4,9);c.fillStyle='#52b788';c.fillRect(2,4,1,7);c.fillStyle='#ff8a3d';c.fillRect(2,0,2,1)});
  canvasTex(s,'granata',7,7,(c)=>{c.fillStyle='#1d2a1d';c.fillRect(1,0,5,7);c.fillRect(0,1,7,5);c.fillStyle='#6b8a4a';c.fillRect(1,1,5,5);c.fillStyle='#9fbf7a';c.fillRect(2,2,2,1)});
  canvasTex(s,'razzo',6,16,(c)=>{c.fillStyle='#d62828';c.fillRect(2,0,2,2);c.fillRect(1,2,4,2);c.fillStyle='#e0e5ea';c.fillRect(1,4,4,10);c.fillStyle='#8d99ae';c.fillRect(4,4,1,10);c.fillStyle='#d62828';c.fillRect(0,11,1,4);c.fillRect(5,11,1,4)});
  canvasTex(s,'ombra',10,10,(c)=>{c.fillStyle='rgba(0,0,0,.45)';c.fillRect(2,0,6,10);c.fillRect(0,2,10,6);c.fillRect(1,1,8,8)});
  canvasTex(s,'bolla',48,48,(c)=>{const g=c.createRadialGradient(18,16,2,24,24,23);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.35,'rgba(255,140,150,.35)');g.addColorStop(.85,'rgba(255,75,78,.55)');g.addColorStop(1,'rgba(255,75,78,0)');c.fillStyle=g;c.beginPath();c.arc(24,24,23,0,7);c.fill();
    c.strokeStyle='#ffe0e0';c.lineWidth=2;c.beginPath();c.arc(24,24,20,0,7);c.stroke();c.strokeStyle='rgba(255,255,255,.6)';c.beginPath();c.moveTo(4,24);c.lineTo(44,24);c.stroke();c.fillStyle='#fff';c.fillRect(13,11,5,3);c.fillRect(11,14,3,3)});
  canvasTex(s,'scarpa',20,40,(c)=>{const P=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};P(4,0,12,2,'#222');P(2,2,16,36,'#222');P(4,38,12,2,'#222');
    P(4,2,12,35,'#f2efe8');P(3,6,14,28,'#f2efe8');P(3,30,14,7,'#c9a26b');P(5,2,10,2,'#ffffff');P(7,10,6,16,'#d9d3c8');for(let y=11;y<26;y+=3)P(6,y,8,1,'#5a5560');P(15,8,2,20,'#d62828');P(3,8,1,20,'#d62828')});
  canvasTex(s,'culurgione',8,10,(c)=>{const m=['..dddd..','.dcccdd.','dcckkccd','dccccccd','dcckkccd','dccccccd','dcckkccd','.dcccdd.','..dddd..','........'],k={d:'#a8824e',c:'#f2dcae',k:'#c9a46a'};m.forEach((r,y)=>[...r].forEach((ch,x)=>{if(k[ch]){c.fillStyle=k[ch];c.fillRect(x,y,1,1)}}))});
  canvasTex(s,'siringa',5,18,(c)=>{const P=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};P(2,0,1,5,'#e0e5ea');P(1,5,3,9,'#bfe6ff');P(1,8,3,5,'#ff5964');P(0,14,5,1,'#8d99ae');P(2,15,1,3,'#8d99ae')});
  canvasTex(s,'ganascia',8,10,(c)=>{const P=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};P(0,0,8,10,'#000');P(1,1,6,8,'#ffd23f');P(2,3,4,4,'#3a3a40');P(1,1,6,1,'#fff3a0')});
  canvasTex(s,'spunte',15,8,(c)=>{c.fillStyle='#000';c.fillRect(0,0,15,8);const t=(x,col)=>{c.fillStyle=col;[[0,3],[1,4],[2,5],[3,4],[4,3],[5,2],[6,1]].forEach(([dx,dy])=>c.fillRect(x+dx,dy,1,2))};t(1,'#b8c0c8');t(7,'#b8c0c8')});
  canvasTex(s,'croce',5,5,(c)=>{c.fillStyle='#fff';c.fillRect(2,0,1,5);c.fillRect(0,2,5,1)});
  canvasTex(s,'tramonto',4,64,(c)=>{const g=c.createLinearGradient(0,0,0,64);const L=T.tema.luce;g.addColorStop(0,L[0]);g.addColorStop(.55,L[1]);g.addColorStop(1,L[2]);c.fillStyle=g;c.fillRect(0,0,4,64)});
}

/* ---------- divisione dello schermo ---------- */
export function griglia(n,W,H){
  const land=W>=H;let cols,rows;
  if(n<=1){cols=rows=1}else if(n===2){cols=land?2:1;rows=land?1:2}else if(n<=4){cols=rows=2}else if(n<=6){cols=land?3:2;rows=land?2:3}else if(n<=9){cols=rows=3}else{cols=land?4:3;rows=land?3:4}
  const g=3,cw=(W-g*(cols-1))/cols,ch=(H-g*(rows-1))/rows,out=[];
  for(let i=0;i<n;i++){const cx=i%cols,cy=i/cols|0;out.push({x:Math.round(cx*(cw+g)),y:Math.round(cy*(ch+g)),w:Math.round(cw),h:Math.round(ch)})}
  return out;
}

/* ---------- interfaccia di un giocatore ---------- */
function creaHud(c){
  const el=document.createElement('div');el.className='vhud';el.style.setProperty('--car',c.k.ui);
  el.innerHTML=`<div class="hud"><div class="hl"><img class="px face" alt=""><div><div class="pos"></div><div class="hname"></div><div class="bars"><i class="hp"><b></b></i></div><div class="hsec"><canvas class="px" width="32" height="20"></canvas><i><b></b></i></div></div></div>
    <div class="hr"><b class="lap"></b><span class="time"></span><br><span class="best help"></span><div class="coins"><span class="coin"></span><span class="cn">0</span></div></div></div>
    <div class="spd"><span class="sv">0</span> <small>km/h</small></div><div class="banner" hidden></div>
    <div class="hult"><span class="un"></span><i><b></b></i></div><div class="fog"></div><div class="glitch"></div><div class="contro" hidden><span>⟲</span> CONTROMANO!</div>`;
  hudsEl.append(el);
  const q=s=>el.querySelector(s);
  el.querySelector('.face').src=c.k.face;q('.hname').textContent=c.nome;
  return{el,pos:q('.pos'),lap:q('.lap'),time:q('.time'),best:q('.best'),cn:q('.cn'),coins:q('.coins'),hp:q('.hp b'),sec:q('.hsec'),secIco:q('.hsec canvas'),secBar:q('.hsec b'),spd:q('.sv'),ban:q('.banner'),ult:q('.hult'),un:q('.hult .un'),ub:q('.hult b'),fog:q('.fog'),gl:q('.glitch'),contro:q('.contro'),icoFor:null,bT:0,uOk:null};
}

class Scena extends Phaser.Scene{
  constructor(){super('gara')}
  create(){
    scena=this;Suoni.reset();
    this.sim=cfg.sim||new Sim({racers:cfg.racers,diff:livelloSalvato(),modo:cfg.modo||modoSalvato(),pista:cfg.pista||pistaSalvata()});
    makeTextures(this); /* dopo la simulazione: è lei che sceglie il campo da disegnare */
    this.events.once('shutdown',()=>{this.scale.off('resize',this.onResize,this)});
    const world=[];const add=o=>{world.push(o);return o};this.add_=add;
    add(this.add.image(0,0,'mondo').setOrigin(0).setDepth(0));
    this.segni=add(this.add.renderTexture(0,0,T.W,T.H).setOrigin(0).setDepth(1));this.segniDirty=false;

    const P=(tex,c,depth)=>add(this.add.particles(0,0,tex,{emitting:false,...c}).setDepth(depth));
    this.E={
      fumo:P('fumo',{lifespan:{min:700,max:1200},speed:{min:4,max:22},scale:{start:.35,end:1.3},alpha:{start:.45,end:0},tint:0xece6f0,rotate:{min:0,max:90}},2),
      polvere:P('fumo',{lifespan:600,speed:{min:10,max:40},scale:{start:.25,end:.8},alpha:{start:.7,end:0},tint:0xc4b2a0},2),
      scarico:P('fumo',{lifespan:450,speed:{min:20,max:45},scale:{start:.15,end:.45},alpha:{start:.5,end:0},tint:0x5a5560},2),
      sugo:P('px',{lifespan:{min:350,max:700},speed:{min:60,max:220},scale:{start:3,end:1},alpha:{start:1,end:0},tint:[0xc1121f,0xe63946,0xf2dcae],gravityY:0},6),
      verde:P('fumo',{lifespan:1700,speed:{min:15,max:35},scale:{start:.3,end:1.6},alpha:{start:.55,end:0},tint:0xaad796,rotate:{min:0,max:180}},5),
      cuori:P('cuore',{lifespan:1100,speed:{min:15,max:30},scale:{start:1.2,end:1.6},alpha:{start:1,end:0},tint:0xff8fab},5),
      scie:P('px',{lifespan:220,speed:{min:5,max:10},scaleX:{start:1,end:.5},scaleY:{start:4,end:1},alpha:{start:.7,end:0},tint:0xffffff},5),
      fuoco:P('fumo',{lifespan:{min:300,max:750},speed:{min:30,max:210},scale:{start:.7,end:2.4},alpha:{start:1,end:0},color:[0xffffd0,0xffc040,0xff6a20,0x7a2010],blendMode:Phaser.BlendModes.ADD,rotate:{min:0,max:180}},6),
      nero:P('fumo',{lifespan:{min:1400,max:2600},speed:{min:10,max:60},scale:{start:1,end:3.4},alpha:{start:.65,end:0},tint:0x2c2430,rotate:{min:0,max:120}},5),
      danno:P('fumo',{lifespan:{min:700,max:1200},speed:{min:8,max:25},scale:{start:.4,end:1.6},alpha:{start:.55,end:0},tint:0x3a3440},5),
      fiamme:P('fumo',{lifespan:{min:250,max:450},speed:{min:10,max:40},scale:{start:.5,end:.1},alpha:{start:1,end:0},color:[0xffffa0,0xffa030,0xff4010],blendMode:Phaser.BlendModes.ADD},6),
      detriti:P('px',{lifespan:{min:500,max:1100},speed:{min:90,max:300},scale:{start:2,end:1},alpha:{start:1,end:.2},rotate:{min:0,max:360}},5),
      bossoli:P('px',{lifespan:350,speed:{min:40,max:80},scale:1,alpha:{start:1,end:0},tint:0xe0b040},5),
      luccichio:P('px',{lifespan:{min:250,max:500},speed:{min:30,max:110},scale:{start:1.5,end:0},color:[0xffffff,0xffe070,0xffb020],blendMode:Phaser.BlendModes.ADD},6),
      nebbia:P('fumo',{lifespan:{min:1200,max:2000},speed:{min:5,max:25},scale:{start:1.2,end:3.2},alpha:{start:.5,end:0},tint:0x9fd08a,rotate:{min:0,max:180}},7),
      croci:P('croce',{lifespan:900,speed:{min:20,max:60},scale:{start:2,end:1},alpha:{start:1,end:0},tint:0x57d26b,blendMode:Phaser.BlendModes.ADD},6),
      codice:P('px',{lifespan:700,speed:{min:20,max:90},scaleX:1,scaleY:{start:3,end:1},alpha:{start:1,end:0},tint:0x39ff14,blendMode:Phaser.BlendModes.ADD},6),
      spruzzi:P('fumo',{lifespan:{min:250,max:480},speed:{min:20,max:70},scale:{start:.25,end:.9},alpha:{start:.4,end:0},tint:0xcfe0ee},2),
      gocce:T.tema.pioggia?P('goccia',{lifespan:320,speed:0,scale:{start:.15,end:.9},alpha:{start:.5,end:0},tint:0xd8e8f8},1.5):null,
      carica:P('px',{lifespan:{min:180,max:340},speed:{min:40,max:130},scale:{start:1.4,end:0},alpha:{start:1,end:.3},blendMode:Phaser.BlendModes.ADD},6),
      scintille:P('px',{lifespan:{min:200,max:500},speed:{min:90,max:320},scale:{start:1.3,end:0},color:[0xffffcc,0xffd23f,0xff8a3d,0xa03000],blendMode:Phaser.BlendModes.ADD},6),
    };

    // auto: sprite, ombra, fari, lampo della canna
    this.vis=this.sim.cars.map((c,i)=>{
      const key='auto'+i,tex=canvasTex(this,key,48,84,()=>{});
      const v={tex,skL:null,skR:null,smokeT:0,
        ombra:add(this.add.image(c.x,c.y,key).setTint(0x000000).setTintMode(Phaser.TintModes.FILL).setAlpha(.4).setDepth(3)),
        spr:add(this.add.image(c.x,c.y,key).setDepth(4)),
        cono:add(this.add.image(c.x,c.y,'cono').setOrigin(0,.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(T.tema.fari).setDepth(7)),
        mir:add(this.add.image(0,0,'mirino').setDepth(8.5).setVisible(false)),mirT:0,mirK:1,pop:0,
        muz:add(this.add.image(0,0,'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe080).setScale(.5).setDepth(7).setVisible(false)),
        aura:add(this.add.image(0,0,'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setDepth(3.5).setVisible(false)),
        sir:add(this.add.image(0,0,'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(7).setVisible(false)),
        bolla:add(this.add.image(0,0,'bolla').setScale(1.5).setDepth(4.6).setVisible(false)),
        gan:[0,1].map(()=>add(this.add.image(0,0,'ganascia').setDepth(4.4).setVisible(false))),
        spunte:add(this.add.image(0,0,'spunte').setScale(1.6).setDepth(8).setVisible(false)),sirT:0};
      this.paintCar(c,v,0);return v});
    this.bImg=[];for(let i=0;i<160;i++)this.bImg.push(add(this.add.image(0,0,'proiettile').setBlendMode(Phaser.BlendModes.ADD).setDepth(6).setVisible(false)));
    this.cImg=[];for(let i=0;i<100;i++)this.cImg.push({img:add(this.add.image(0,0,'moneta').setDepth(2.5).setVisible(false)),gl:add(this.add.image(0,0,'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc040).setScale(.45).setAlpha(.5).setDepth(6).setVisible(false))});
    this.fx=[];for(let i=0;i<12;i++)this.fx.push({ring:add(this.add.image(0,0,'anello').setDepth(6).setBlendMode(Phaser.BlendModes.ADD).setVisible(false)),lamp:add(this.add.image(0,0,'glow').setDepth(7).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb050).setVisible(false))});this.fxI=0;
    this.pVis=new Map();this.hVis=new Map();this.tow=add(this.add.graphics().setDepth(4.5));
    const L=T.tema.lampi;T.lamps.forEach(([lx,ly],i)=>add(this.add.image(lx,ly,'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(L[i%L.length]).setScale(2.4).setAlpha(T.tema.lampA).setDepth(7)));

    // telecamere: una per giocatore sullo schermo, più lo strato di luce del tramonto
    hudsEl.innerHTML='';
    this.view=cfg.viewers.map((vw,i)=>{const c=this.sim.car(vw.id);
      const cam=i===0?this.cameras.main:this.cameras.add(0,0,10,10);
      return{id:vw.id,ctrl:vw.ctrl,c,cam,camX:c.x,camY:c.y,hud:creaHud(c),zoom:1,zk:1,punch:0,trauma:0,tt:Math.random()*99}});
    this.luce=this.add.image(0,0,'tramonto').setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.pioggia=T.tema.pioggia?this.add.tileSprite(0,0,16,16,'pioggia').setOrigin(0).setAlpha(MOTO.matches?.4:.9):null;
    this.uiCam=this.cameras.add(0,0,this.scale.width,this.scale.height);
    this.uiCam.ignore(world);
    const pochi=this.view.length<=2;
    for(const v of this.view){v.cam.ignore(this.pioggia?[this.luce,this.pioggia]:this.luce);
      if(!leggera)try{v.cam.filters.external.addVignette(.5,.5,.9,.32,0x2a0f36)}catch(e){}
      if(pochi&&!leggera)try{Phaser.Actions.AddEffectBloom(v.cam,{threshold:.82,blurRadius:3,blurSteps:3,blendAmount:.55})}catch(e){}}
    this.onResize();this.scale.on('resize',this.onResize,this);
    for(const v of this.view){v.cam.setZoom(v.zoom*1.7).centerOn(v.c.x,v.c.y).zoomTo(v.zoom,2600,'Sine.easeInOut')}
    for(const v of this.view)this.banner(v,this.sim.arena?'Colosseo: distruggili tutti!':this.sim.retro?'Retromarcia: sterzo al contrario!':pistaDi(T.id).nome);
    this.trap=this.sim.arena?TRAPPOLE.map(q=>this.creaTrappola(q)):null;
    this.miniBg=null;this.stopT=0;this.lento=0;
    this.endT=0;this.frameN=0;this.paused=false;this.shown=false;
  }
  onResize(){
    const W=this.scale.width,H=this.scale.height,rects=griglia(this.view.length,W,H);
    /* più giocatori: minimappa e pausa sul bordo tra due colonne (una sola colonna: in basso a destra);
       ogni tachimetro va sul lato lontano da quel bordo, così non si sovrappongono */
    const cols=rects.filter(r=>r.y===rects[0].y).length,half=cols>1?Math.floor(cols/2):0;
    play.classList.toggle('fitta',cols>=3);
    play.style.setProperty('--z',Math.min(H/1080,W/1920));
    play.style.setProperty('--mx',(cols>1?rects[half].x-1.5:W-76)+'px');
    this.view.forEach((v,i)=>{const r=rects[i];v.hud.el.classList.toggle('dx',cols>1&&i%cols>=half);v.cam.setViewport(r.x,r.y,r.w,r.h);v.zoom=Math.max(this.sim.arena?.4:.5,Math.min(r.w,r.h)/((TOUCH&&Math.min(r.w,r.h)<520?500:400)*(this.sim.arena?1.35:1)));if(this.sim&&this.sim.state!=='count')v.cam.setZoom(v.zoom);
      /* in percentuale: #huds è rientrato dalle zone sicure del telefono, i riquadri lo seguono */
      Object.assign(v.hud.el.style,{left:r.x/W*100+'%',top:r.y/H*100+'%',width:r.w/W*100+'%',height:r.h/H*100+'%'});v.hud.el.classList.toggle('small',r.w<520||r.h<330)});
    if(this.uiCam)this.uiCam.setSize(W,H);if(this.luce)this.luce.setDisplaySize(W,H);if(this.pioggia)this.pioggia.setSize(W,H);
  }
  paintCar(c,v,t){const x=v.tex.context;x.clearRect(0,0,48,84);x.save();x.translate(4,4);car(x,c.k.v,t);x.restore();v.tex.refresh()}
  togglePause(){if(this.shown)return;if(cfg.online){mostra('pauseOv',$('pauseOv').hidden);return}this.paused=!this.paused;Musica.pausa(this.paused);if(this.paused)Suoni.silenzio();mostra('pauseOv',this.paused)}
  emit(E,x,y,n,angDeg,spread){if(angDeg!==undefined)E.setEmitterAngle({min:angDeg-spread,max:angDeg+spread});else E.setEmitterAngle({min:0,max:360});E.emitParticleAt(x,y,leggera&&n>1?Math.ceil(n/2):n)}
  /* fermo immagine sui colpi grossi: si ferma la simulazione, non telecamera e comandi. Mai online: la gara è di tutti.
     Gli eventi si leggono solo a gara in moto: più colpi nello stesso istante valgono come il più forte. */
  fermo(t){if(!cfg.online)this.stopT=Math.max(this.stopT,this.view.length>1?t*.5:t)}
  /* misura i fotogrammi: se per tre secondi sta sotto i 40 al secondo passa alla grafica leggera */
  qualita(ms){
    if(leggera||this.sim.state!=='race'||ms>250)return;
    this.lento=ms>25?this.lento+ms:Math.max(0,this.lento-ms*2);if(this.lento<3000)return;
    leggera=true;for(const v of this.view)try{v.cam.filters.external.clear();v.cam.filters.internal.clear()}catch(e){}
  }
  viewOf(id){return this.view.find(v=>v.id===id)}
  /* scossa a "trauma": i colpi si sommano, l'ampiezza va col quadrato e si spegne da sola (vedi update) */
  shake(v,k){if(v&&k>0&&!MOTO.matches)v.trauma=Math.min(1,v.trauma+Math.min(.6,k*.09))}
  banner(v,t){if(!v)return;const b=v.hud.ban;b.textContent=t;b.hidden=false;clearTimeout(v.hud.bT);v.hud.bT=setTimeout(()=>b.hidden=true,1800)}
  sprite(key,depth,blend){const im=this.add_(this.add.image(0,0,key).setDepth(depth));this.uiCam.ignore(im);if(blend)im.setBlendMode(blend);return im}

  /* ---------- trappole dell'arena ---------- */
  creaTrappola(q){
    const o={q,st:0,gl:this.sprite('glow',q.t==='fuoco'?2.6:2.3,Phaser.BlendModes.ADD).setPosition(q.x,q.y).setTint(0xff3020).setVisible(false),l:[]};
    if(q.t==='lame')for(let k=-3;k<=3;k++)o.l.push(this.sprite('lama',2.6).setPosition(q.x+Math.cos(q.a)*q.l*k/3,q.y+Math.sin(q.a)*q.l*k/3).setVisible(false));
    return o;
  }
  disegnaTrappole(){
    const S=this.sim;
    for(const o of this.trap){const q=o.q,st=S.state==='race'?statoTrappola(q,S.raceT):0,lam=Math.floor(S.clock*8)%2;
      if(st!==o.st){o.st=st;if(st)Suoni.trappola(q,st);if(st!==2)o.l.forEach(l=>l.setVisible(false))}
      o.gl.setVisible(st>0);if(!st)continue;
      if(q.t==='lame'){o.gl.setScale(q.a?1.6:4.6,q.a?4.6:1.6).setAlpha(st===1?(lam?.9:.25):.35);
        if(st===2)o.l.forEach((l,i)=>l.setVisible(true).setRotation(S.clock*(i%2?16:-16)));
        else if(Math.random()<.4)this.emit(this.E.scintille,q.x+Math.cos(q.a)*q.l*(Math.random()*2-1),q.y+Math.sin(q.a)*q.l*(Math.random()*2-1),1)}
      else{o.gl.setScale(q.r/18).setAlpha(st===1?(lam?.75:.2):.7).setTint(st===1?0xff3020:0xff8030);
        for(let i=0;i<(st===2?(leggera?3:7):1);i++){const r=Math.sqrt(Math.random())*q.r,t=Math.random()*7;this.emit(st===2?this.E.fiamme:this.E.danno,q.x+Math.cos(t)*r,q.y+Math.sin(t)*r,1,-90,30)}
        if(st===2&&Math.random()<.35)this.emit(this.E.fuoco,q.x+(Math.random()-.5)*q.r,q.y+(Math.random()-.5)*q.r,1)}}
  }
  /* frecce sul bordo dello schermo verso i nemici più vicini fuori vista (al massimo tre) */
  frecce(v){
    const S=this.sim,h=v.hud,w=v.cam.width/v.cam.zoom/2,k=v.cam.height/v.cam.zoom/2;if(!h.fr)h.fr=[0,1,2].map(()=>{const e=document.createElement('i');e.className='freccia';h.el.prepend(e);return e});
    const l=this.shown||v.c.dead?[]:S.cars.filter(c=>c!==v.c&&!c.dead&&!(c.fx.ghost>0)&&(Math.abs(c.x-v.camX)>w||Math.abs(c.y-v.camY)>k)).map(c=>({c,dx:c.x-v.camX,dy:c.y-v.camY})).sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy));
    h.fr.forEach((e,i)=>{const o=l[i];if(e.hidden!==!o)e.hidden=!o;if(!o)return;const s=Math.min(w*.93/Math.abs(o.dx||1),k*.88/Math.abs(o.dy||1));
      e.style.left=50+o.dx*s/w*50+'%';e.style.top=50+o.dy*s/k*50+'%';e.style.transform='translate(-50%,-50%) rotate('+Math.atan2(o.dy,o.dx)+'rad)';e.style.setProperty('--fc',o.c.k.ui);e.style.opacity=i?.55:1});
  }

  /* ---------- effetti ---------- */
  esplodiFx(x,y,k){
    this.emit(this.E.fuoco,x,y,Math.round(34*k));this.emit(this.E.nero,x,y,Math.round(16*k));this.emit(this.E.scintille,x,y,Math.round(26*k));
    const f=this.fx[this.fxI++%this.fx.length];
    f.ring.setVisible(true).setPosition(x,y).setScale(.2).setAlpha(.9);this.tweens.add({targets:f.ring,scale:3.2*k,alpha:0,duration:420,ease:'Cubic.easeOut',onComplete:()=>f.ring.setVisible(false)});
    f.lamp.setVisible(true).setPosition(x,y).setScale(5*k).setAlpha(1);this.tweens.add({targets:f.lamp,scale:2*k,alpha:0,duration:650,onComplete:()=>f.lamp.setVisible(false)});
    this.segni.stamp('bruciatura',null,x,y,{scale:2.2*k});this.segniDirty=true;
    for(const v of this.view){const d=Math.hypot(x-v.c.x,y-v.c.y);if(d<500)this.shake(v,(14-d/50)*k)}
  }
  eventi(ev){
    const S=this.sim;
    const mio=id=>!!this.viewOf(id),auto=id=>S.car(id);
    for(const e of ev){const v=e.id!==undefined?this.viewOf(e.id):null;Suoni.evento(e,auto,mio);
      switch(e.e){
        case 'spark':this.emit(this.E.scintille,e.x,e.y,e.n,e.a!==undefined?e.a*DEG:undefined,55);break;
        case 'shell':this.emit(this.E.bossoli,e.x,e.y,1,e.a*DEG,30);break;
        case 'blast':this.emit(this.E.scintille,e.x,e.y,8,e.a*DEG,25);this.emit(this.E.fumo,e.x,e.y,3);this.shake(v,2);break;
        case 'launch':this.emit(this.E.fumo,e.x,e.y,6);this.shake(v,2);break;
        case 'shake':this.shake(v,e.k);if(v){Suoni.urto(e.k);if(v.ctrl in PAD)Controller.vibra(PAD[v.ctrl],e.k/10,90+e.k*12)}break;
        /* colpo a segno di un giocatore: mirino sul bersaglio, sussulto dell'auto, suono di conferma */
        case 'hit':{if(e.d<3)break;const i=S.cars.findIndex(c=>c.id===e.id),q=this.vis[i];if(!q)break;q.pop=Math.max(q.pop,Math.min(.22,.05+e.d/160));
          const da=e.by&&this.viewOf(e.by);if(da){q.mirT=.18;q.mirK=1+Math.min(1,e.d/45);Suoni.colpo(e.d);if(e.d>=20){this.fermo(.04);if(da.ctrl in PAD)Controller.vibra(PAD[da.ctrl],.35,70)}}break}
        case 'turbo':{const d=e.a*DEG+180;this.emit(this.E.fiamme,e.x,e.y,6*e.lvl,d,18);this.emit(this.E.scintille,e.x,e.y,4*e.lvl,d,25);this.emit(this.E.scarico,e.x,e.y,3);this.shake(v,1.5*e.lvl);if(v){v.punch=.035*e.lvl;Suoni.turbo(e.lvl)}break}
        case 'molotov':this.emit(this.E.fuoco,e.x,e.y,14);this.segni.stamp('bruciatura',null,e.x,e.y,{scale:2.6});this.segniDirty=true;break;
        case 'boom':{
          if(e.col){this.E.detriti.setParticleTint(parseInt(e.col.slice(1),16));this.emit(this.E.detriti,e.x,e.y,18)}
          this.esplodiFx(e.x,e.y,e.k);
          if(e.v!==undefined){const vv=this.viewOf(e.v),vb=e.by!==null?this.viewOf(e.by):null;
            if(vv||(vb&&e.by!==e.v))this.fermo(.09);
            if(vb&&e.by!==e.v){if(!MOTO.matches)vb.punch=-.07;if(vb.ctrl in PAD)Controller.vibra(PAD[vb.ctrl],.7,180)}
            if(vv){this.banner(vv,'Sei saltato in aria!');vv.cam.flash(120,255,200,140)}
            if(vb&&e.by!==e.v){this.banner(vb,'Distrutto '+S.car(e.v).nome+'!');vb.cam.flash(120,255,200,140)}}
          break}
        case 'flat':this.banner(v,'Gomme forate!');this.shake(v,4);break;
        case 'lap':this.banner(v,e.lap===S.laps-1?'Ultimo giro!':'Giro '+(e.lap+1)+'/'+S.laps);break;
        case 'fine':for(const vv of this.view){if(!vv.c.done)this.banner(vv,(S.arena?'Tempo scaduto':'Gara finita')+'! Sei '+vv.c.rank+'°')}Suoni.conto(true);break;
        case 'finish':if(v){this.banner(v,e.rank===1?'Primo posto!':'Arrivato '+e.rank+'°');v.cam.zoomTo(v.zoom*1.25,1500,'Sine.easeOut')}break;
        case 'coin':this.emit(this.E.luccichio,e.x,e.y,8);if(v){const b=v.hud.coins;b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}break;
        case 'via':for(const vv of this.view)vv.cam.flash(180,255,230,160);break;
        case 'mossa':this.mossaFx(e);break;
        case 'preso':this.emit(this.E.luccichio,e.x,e.y,24);this.banner(v,'Catturato!');break;
        case 'pestone':this.emit(this.E.polvere,e.x,e.y,26);this.emit(this.E.scintille,e.x,e.y,10);for(const vv of this.view){const d=Math.hypot(e.x-vv.c.x,e.y-vv.c.y);if(d<600)this.shake(vv,12-d/60)}break;
        case 'ganasce':this.banner(v,'Ganasce!');break;
        case 'tilt':this.banner(v,'Virus! Comandi invertiti');break;
        case 'impiattato':this.emit(this.E.sugo,e.x,e.y,26);for(const vv of this.view)if(vv.id===e.id){this.banner(vv,'Impiattato!');this.shake(vv,5)}break;
        case 'splat':this.emit(this.E.sugo,e.x,e.y,10);break;
        case 'corto':this.cortoFx(e);for(const vv of this.view)if(e.ids&&e.ids.includes(vv.id)){this.banner(vv,'Folgorato!');this.shake(vv,6)}break;
        case 'punto':this.emit(this.E.luccichio,e.x,e.y,10);this.banner(v,'Vaccinato!');break;
      }
    }
  }
  cortoFx(e){
    const g=this.add.graphics().setDepth(8);this.uiCam.ignore(g);
    let n=0;const lampo=()=>{g.clear();if(n++>8){g.destroy();return}
      for(let i=1;i<e.pts.length;i++){const[a,b]=[e.pts[i-1],e.pts[i]],seg=8,pts=[a];for(let k=1;k<seg;k++){const t=k/seg,dx=b[1]-a[1],dy=a[0]-b[0],d=Math.hypot(dx,dy)||1,j=(Math.random()-.5)*36;pts.push([a[0]+(b[0]-a[0])*t+dx/d*j,a[1]+(b[1]-a[1])*t+dy/d*j])}pts.push(b);
        for(const[w,col,al]of[[10,0x2a7de1,.45],[4,0xffe066,1],[2,0xffffff,1]]){g.lineStyle(w,col,al);g.beginPath();g.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>g.lineTo(p[0],p[1]));g.strokePath()}
        this.emit(this.E.scintille,b[0],b[1],6)}
      this.time.delayedCall(60,lampo)};lampo();
  }
  mossaFx(e){
    const S=this.sim,c=S.car(e.id);if(!c)return;const i=S.cars.indexOf(c),vis=this.vis[i],col=parseInt(c.k.ui.slice(1),16);
    for(const vv of this.view)if(vv.id===c.id)this.banner(vv,c.k.u.toUpperCase()+'!');
    const vo=this.viewOf(c.id);if(vo)vo.cam.flash(200,col>>16,col>>8&255,col&255);
    const f=this.fx[this.fxI++%this.fx.length];f.ring.setVisible(true).setPosition(e.x,e.y).setScale(.3).setAlpha(1).setTint(col);
    this.tweens.add({targets:f.ring,scale:e.m==='calcio'?5.5:4,alpha:0,duration:600,ease:'Cubic.easeOut',onComplete:()=>{f.ring.setVisible(false).clearTint()}});
    if(e.m==='fumo')this.emit(this.E.verde,e.x,e.y,40);
    else if(e.m==='blocco')vis.sirT=1.6;
    else if(e.m==='calcio'){this.emit(this.E.scintille,e.x,e.y,40);this.emit(this.E.polvere,e.x,e.y,20);for(const vv of this.view){const d=Math.hypot(e.x-vv.c.x,e.y-vv.c.y);if(d<400)this.shake(vv,10-d/50)}}
    else if(e.m==='seduta')this.emit(this.E.croci,e.x,e.y,26);
    else if(e.m==='rimorchio')this.emit(this.E.cuori,e.x,e.y,20);
    else if(e.m==='visualizzato')this.emit(this.E.fumo,e.x,e.y,18);
    else if(e.m==='virus')this.emit(this.E.codice,e.x,e.y,40);
    else if(e.m==='culurgiones')this.emit(this.E.fumo,e.x,e.y,22);
  }
  fxCar(c,v,dt,viewer){
    const spd=Math.hypot(c.vx,c.vy),fx=Math.cos(c.a),fy=Math.sin(c.a),bx=c.x-fx*20,by=c.y-fy*20;
    const L=[bx+fy*11,by-fx*11],R=[bx-fy*11,by+fx*11];
    const skid=!c.dead&&(Math.abs(c.vs)>95||(c.hb&&spd>80))&&!c.off;
    if(skid){
      if(v.skL)for(const[a,b]of[[v.skL,L],[v.skR,R]]){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,d/2|0);for(let k=0;k<=n;k++){const t=k/n;this.segni.stamp('segno',null,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)}this.segniDirty=true}
      v.skL=L;v.skR=R;if(Math.random()<.7){this.emit(this.E.fumo,L[0],L[1],1);this.emit(this.E.fumo,R[0],R[1],1)}
    }else v.skL=v.skR=null;
    if(!c.dead&&(c.off||c.sterro)&&spd>60&&Math.random()<.8){const back=Math.atan2(-c.vy,-c.vx)*DEG;this.emit(this.E.polvere,L[0],L[1],1,back,40);this.emit(this.E.polvere,R[0],R[1],1,back,40)}
    if(T.tema.pioggia&&!c.dead&&!c.off&&spd>140&&Math.random()<.45){const back=Math.atan2(-c.vy,-c.vx)*DEG,q=Math.random()<.5?L:R;this.emit(this.E.spruzzi,q[0],q[1],1,back,30)}
    const hpr=c.hp/c.hpMax;
    if(c.dead||hpr<.5){if(Math.random()<(c.dead?.5:hpr<.25?.4:.2))this.emit(this.E.danno,c.x+(Math.random()-.5)*14,c.y+(Math.random()-.5)*14,1)}
    if(c.dead||hpr<.25){if(Math.random()<.6)this.emit(this.E.fiamme,c.x+fx*14+(Math.random()-.5)*10,c.y+fy*14+(Math.random()-.5)*10,1)}
    if(c.dead)return;
    /* derapata in carica: scintille dalle ruote, arancio al livello 1, azzurre al livello 2 */
    const dl=c.hb&&!c.off?(c.driftT>DRIFT[3]?2:c.driftT>DRIFT[2]?1:0):0;
    if(dl&&Math.random()<.85){const back=Math.atan2(-fy,-fx)*DEG;this.E.carica.setParticleTint(dl===2?0x6fd8ff:0xffa030);this.emit(this.E.carica,L[0],L[1],1,back,35);this.emit(this.E.carica,R[0],R[1],1,back,35)}
    if(c.turboT>0&&Math.random()<.9){const m=this.sim.marcia(c);this.emit(this.E.fiamme,c.x-Math.cos(m)*34,c.y-Math.sin(m)*34,2,m*DEG+180,12)}
    v.smokeT-=dt;
    if(v.smokeT<=0){v.smokeT=c.thr?.06:.2;const ex=c.x-fx*33,ey=c.y-fy*33,back=Math.atan2(-fy,-fx)*DEG;
      if(c.k.fx==='smoke')this.emit(this.E.verde,ex,ey,1,back,25);
      else if(c.k.fx==='hearts'&&Math.random()<.5)this.emit(this.E.cuori,ex,ey,1,back,30);
      else if(c.thr)this.emit(this.E.scarico,ex,ey,1,back,15)}
    if(viewer&&c.slip&&Math.random()<.5)this.emit(this.E.scie,c.x+(Math.random()-.5)*60,c.y+(Math.random()-.5)*60,1,Math.atan2(-c.vy,-c.vx)*DEG,3);
  }
  /* proiettili, monete, oggetti in pista */
  disegnaOggetti(dt){
    const S=this.sim;
    this.bImg.forEach((im,i)=>{const b=S.bullets[i];if(!b){if(im.visible)im.setVisible(false);return}im.setVisible(true).setPosition(b.x,b.y).setScale(b.scl).setRotation(Math.atan2(b.vy,b.vx)+Math.PI/2)});
    this.cImg.forEach((o,i)=>{const k=S.coins[i];if(!k){if(o.img.visible){o.img.setVisible(false);o.gl.setVisible(false)}return}
      const sx=Math.abs(Math.cos(k.t*5)),bob=Math.sin(k.t*4)*1.5,blink=k.t>11&&Math.floor(k.t*8)%2;
      o.img.setVisible(true).setPosition(k.x,k.y+bob).setScale(Math.max(.15,sx)*1.6,1.6).setAlpha(blink?.3:1);o.gl.setVisible(true).setPosition(k.x,k.y).setAlpha(.35+.2*Math.sin(k.t*6))});
    const seenP=new Set();
    for(const p of S.proj){seenP.add(p.id);let o=this.pVis.get(p.id);
      if(!o){o=p.t==='razzo'?{img:this.sprite('razzo',6.5)}:p.t==='sfera'?{img:this.sprite('bolla',6.5)}:p.t==='siringa'?{img:this.sprite('siringa',6.5).setScale(2)}:p.t==='culurgione'?{img:this.sprite('culurgione',6.5).setScale(2.4),sh:this.sprite('ombra',2.6).setScale(1.2).setAlpha(.5)}:{img:this.sprite(p.t==='molotov'?'bottiglia':'granata',6.5),sh:this.sprite('ombra',2.6)};this.pVis.set(p.id,o)}
      if(p.t==='sfera'){o.img.setPosition(p.x,p.y).setRotation(p.t0*9).setScale(.7+.1*Math.sin(p.t0*20));if(Math.random()<.6)this.emit(this.E.luccichio,p.x,p.y,1);continue}
      if(p.t==='siringa'){o.img.setPosition(p.x,p.y).setRotation(p.a+Math.PI/2);continue}
      if(p.t==='culurgione'){const h=Math.sin(Math.min(1,p.t0/1.5)*Math.PI)*10;o.img.setPosition(p.x,p.y-h).setRotation(p.t0*11);o.sh.setPosition(p.x,p.y+4);if(Math.random()<.35)this.emit(this.E.fumo,p.x,p.y-h,1);continue}
      if(p.t==='razzo'){o.img.setPosition(p.x,p.y).setRotation(p.a+Math.PI/2);const bx=p.x-Math.cos(p.a)*8,by=p.y-Math.sin(p.a)*8,back=p.a*DEG+180;this.emit(this.E.fumo,bx,by,1,back,15);this.emit(this.E.fiamme,bx,by,1,back,10)}
      else{o.img.setPosition(p.x,p.y-p.h*26).setScale(1+p.h*.8).setRotation(p.t0*14);o.sh.setPosition(p.x,p.y).setScale(1-p.h*.4)}}
    for(const[id,o]of this.pVis)if(!seenP.has(id)){o.img.destroy();o.sh&&o.sh.destroy();this.pVis.delete(id)}
    const seenH=new Set();
    for(const h of S.hz){seenH.add(h.id);let o=this.hVis.get(h.id);
      if(h.t==='nube'){if(!o){o={};this.hVis.set(h.id,o)}const n=h.life>1.5?4:1;for(let i=0;i<n;i++){const r=Math.random()*h.r,t=Math.random()*7;this.emit(this.E.nebbia,h.x+Math.cos(t)*r,h.y+Math.sin(t)*r,1)}continue}
      if(h.t==='scarpa'){if(!o){o={sh:this.sprite('ombra',2.6),img:this.sprite('scarpa',9)};this.hVis.set(h.id,o)}
        const a=Math.max(0,h.arm);o.sh.setPosition(h.x,h.y).setScale(6-Math.min(1,a)*4,9-Math.min(1,a)*6).setAlpha(.9);o.img.setPosition(h.x,h.y-a*260).setScale(3.2-Math.min(1,a)*.8).setAlpha(a>0?1:Math.min(1,h.life/.6));continue}
      if(!o){if(h.t==='mina')o={img:this.sprite('mina',2.4).setScale(S.arena?1.5:1),l:this.sprite('luce',2.45).setScale(S.arena?1.5:1)};else if(h.t==='chiodi')o={img:this.sprite('chiodi',2.4).setScale(h.r?h.r/34:1,1)};else o={gl:this.sprite('glow',6.5,Phaser.BlendModes.ADD)};
        if(o.img)o.img.setPosition(h.x,h.y).setRotation(h.t==='chiodi'?h.a+Math.PI/2:0);if(o.l)o.l.setPosition(h.x,h.y);if(o.gl)o.gl.setPosition(h.x,h.y).setTint(0xff7a30).setScale(2.6*h.r/46);this.hVis.set(h.id,o)}
      if(h.t==='mina')o.l.setAlpha(h.arm>0?.3:(Math.floor(S.clock*4)%2?1:.15));
      else if(h.t==='chiodi'){if(h.life<1.5)o.img.setAlpha(Math.floor(h.life*8)%2?.4:1)}
      else{const a=Math.min(1,h.life/1.2);o.gl.setAlpha(.55*a+.15*Math.random());
        for(let i=0;i<3;i++){const r=Math.random()*h.r,t=Math.random()*7;this.emit(this.E.fiamme,h.x+Math.cos(t)*r,h.y+Math.sin(t)*r,1,-90,40)}
        if(Math.random()<.2)this.emit(this.E.nero,h.x,h.y,1)}}
    for(const[id,o]of this.hVis)if(!seenH.has(id)){o.img&&o.img.destroy();o.sh&&o.sh.destroy();o.l&&o.l.destroy();o.gl&&o.gl.destroy();this.hVis.delete(id)}
  }

  update(time,delta){
    if(this.paused){this.hud();return}
    const dt=Math.min(.033,delta/1000),S=this.sim;this.frameN++;this.qualita(delta);
    if(this.stopT>0)this.stopT-=dt;else this.passo(S,dt);
    this.riprendi(S,dt);
  }
  /* un passo di gara: comandi, simulazione, effetti, auto */
  passo(S,dt){
    const inputs={};for(const v of this.view){const i=v.ctrl&&keys[v.ctrl]?toInput(keys[v.ctrl]):NOINPUT;inputs[v.id]=v.ctrl in PAD?Controller.unisci(i,PAD[v.ctrl]):i}
    if(cfg.inputs)Object.assign(inputs,cfg.inputs());
    S.step(dt,inputs);
    if(cfg.onTick)cfg.onTick(S,dt);
    /* contromano: bip ripetuto e una vibrazione leggera finché non ti giri */
    for(const v of this.view){if(!v.c.contro||this.shown){v.cmT=0;continue}
      v.cmT=(v.cmT||0)-dt;if(v.cmT<=0){v.cmT=.75;Suoni.contromano();if(v.ctrl in PAD)Controller.vibra(PAD[v.ctrl],.25,90)}}
    // conto alla rovescia
    const el=$('count');let txt='';
    if(S.state==='count'){const n=Math.ceil(S.countT-.6);txt=n>3?'':String(n)}else if(S.raceT<.9)txt='VIA!';
    if(el.textContent!==txt){el.textContent=txt;el.classList.remove('pop');void el.offsetWidth;if(txt){el.classList.add('pop');Suoni.conto(txt==='VIA!')}}
    this.eventi(S.ev);
    if(S.arena&&S.state==='race'){const r=Math.ceil(S.resta());if(r!==this.restaP){this.restaP=r;if(r===60||r===30)for(const v of this.view)this.banner(v,r===60?'Ultimo minuto!':'Ancora 30 secondi!');if(r<=5&&r>0)Suoni.conto(false)}}
    const sdt=S.slowT>0?dt*.35:dt;
    S.cars.forEach((c,i)=>this.fxCar(c,this.vis[i],sdt,!!this.viewOf(c.id)));
    this.disegnaOggetti(sdt);if(this.trap)this.disegnaTrappole();
    if(this.segniDirty){this.segni.render();this.segniDirty=false}
    const tick=this.frameN/5|0;
    /* le decorazioni animate si ridisegnano a turno, un'auto ogni pochi fotogrammi, e solo se qualcuno la vede */
    const inVista=c=>this.view.some(v=>Math.abs(c.x-v.camX)<v.cam.width/v.cam.zoom/2+90&&Math.abs(c.y-v.camY)<v.cam.height/v.cam.zoom/2+90);
    S.cars.forEach((c,i)=>{const v=this.vis[i];
      if((this.frameN+i)%(leggera?8:4)===0&&inVista(c))this.paintCar(c,v,tick);
      const F=c.fx,M=Phaser.TintModes;
      if(c.dead)v.spr.setTint(0x3a3036).setTintMode(M.MULTIPLY);else if(c.flashT>0)v.spr.setTint(0xffffff).setTintMode(M.FILL);
      else if(F.ghost>0)v.spr.setTint(0xdceeff).setTintMode(M.FILL);
      else if(F.tilt>0&&Math.random()<.25)v.spr.setTint(0x39ff14).setTintMode(M.FILL);
      else if(F.scossa>0&&Math.random()<.4)v.spr.setTint(Math.random()<.5?0xffe066:0x9fe8ff).setTintMode(M.FILL);
      else if(F.vacc>0)v.spr.setTint(0xc8a8ff).setTintMode(M.MULTIPLY);
      else if(F.unto>0)v.spr.setTint(Math.floor(S.clock*6)%2?0xffd9a0:0xffb37a).setTintMode(M.MULTIPLY);
      else if(F.piatto>0)v.spr.setTint(0xaaaaaa).setTintMode(M.MULTIPLY);
      else v.spr.clearTint();
      v.spr.setAlpha(F.ghost>0?.35+.15*Math.sin(S.clock*8):c.inv>0&&!c.dead?(Math.floor(c.inv*12)%2?.35:1):1);v.cono.setVisible(!c.dead&&!(F.ghost>0));
      v.ombra.setVisible(!(F.ghost>0));
      const sq=F.piatto>0?[1.3,.8]:[1,1];v.pop*=Math.exp(-14*dt);v.spr.setScale(sq[0]*(1+v.pop),sq[1]*(1-v.pop*.5));
      v.mirT-=dt;v.mir.setVisible(v.mirT>0&&!c.dead);if(v.mirT>0)v.mir.setPosition(c.x,c.y).setScale(v.mirK*(1.5+v.mirT*5)).setAlpha(Math.min(1,v.mirT*9));v.ombra.setScale(sq[0],sq[1]);
      v.muz.setVisible(c.muzT>0).setPosition(c.x+Math.cos(S.marcia(c))*36,c.y+Math.sin(S.marcia(c))*36).setScale(.35+Math.random()*.25);
      const r=c.a+Math.PI/2+(F.giro>0?(1-F.giro/.7)*Math.PI*2:0);v.spr.setPosition(c.x,c.y).setRotation(r);v.ombra.setPosition(c.x+5,c.y+4).setRotation(r);
      v.cono.setPosition(c.x+Math.cos(c.a)*30,c.y+Math.sin(c.a)*30).setRotation(c.a);
      const fx=Math.cos(c.a),fy=Math.sin(c.a),alive=!c.dead;
      v.bolla.setVisible(alive&&F.preso>0);if(F.preso>0)v.bolla.setPosition(c.x,c.y).setScale(1.5+.08*Math.sin(S.clock*14)).setRotation(S.clock*2);
      v.gan.forEach((g,j)=>{const sd=j?14:-14;g.setVisible(alive&&F.ganasce>0).setPosition(c.x+fx*20-fy*sd,c.y+fy*20+fx*sd).setRotation(r)});
      v.spunte.setVisible(F.ghost>0).setPosition(c.x,c.y-46);
      const au=F.cura>0?0x57d26b:F.immune>0?0x6fe0ff:null;v.aura.setVisible(alive&&au!==null);if(au!==null)v.aura.setPosition(c.x,c.y).setTint(au).setAlpha(.45+.2*Math.sin(S.clock*7));
      if(alive&&F.cura>0&&Math.random()<.15)this.emit(this.E.croci,c.x+(Math.random()-.5)*30,c.y+(Math.random()-.5)*30,1,-90,30);
      if(alive&&F.tilt>0&&Math.random()<.3)this.emit(this.E.codice,c.x+(Math.random()-.5)*36,c.y+(Math.random()-.5)*36,1,90,10);
      if(alive&&F.scossa>0&&Math.random()<.5)this.emit(this.E.scintille,c.x+(Math.random()-.5)*30,c.y+(Math.random()-.5)*40,1);
      if(alive&&F.vacc>0&&Math.random()<.2)this.emit(this.E.luccichio,c.x,c.y-20,1,-90,60);
      v.sirT-=sdt;v.sir.setVisible(alive&&v.sirT>0);if(v.sirT>0)v.sir.setPosition(c.x,c.y).setTint(Math.floor(S.clock*8)%2?0xff2030:0x3060ff).setAlpha(.9)});
    this.tow.clear();
    for(const c of S.cars){if(!c.towBy||!(c.fx.traino>0))continue;const o=S.car(c.towBy);if(!o||Math.hypot(o.x-c.x,o.y-c.y)>420)continue;
      const mo=S.marcia(o),mc=S.marcia(c),ax=o.x-Math.cos(mo)*34,ay=o.y-Math.sin(mo)*34,bx=c.x+Math.cos(mc)*34,by=c.y+Math.sin(mc)*34;
      this.tow.lineStyle(5,0x000000,.6).lineBetween(ax,ay,bx,by).lineStyle(3,0xff8fab,1).lineBetween(ax,ay,bx,by);
      for(let t=.2;t<1;t+=.3){this.tow.fillStyle(0xff4d6d,1).fillRect(ax+(bx-ax)*t-3,ay+(by-ay)*t-3,6,6)}
      if(Math.random()<.2)this.emit(this.E.cuori,(ax+bx)/2,(ay+by)/2,1)}
    Suoni.raffiche(S.cars,dt,id=>!!this.viewOf(id));
    if(this.E.gocce)for(const v of this.view){const w=v.cam.width/v.cam.zoom,h=v.cam.height/v.cam.zoom;for(let i=0;i<(leggera?1:4);i++)this.E.gocce.emitParticleAt(v.camX+(Math.random()-.5)*w,v.camY+(Math.random()-.5)*h,1)}
  }
  /* telecamere, suoni continui, fine gara e pannelli: vanno avanti anche nel fermo immagine */
  riprendi(S,dt){
    /* telecamera: inseguimento con anticipo, zoom che si allarga con la velocità, scossa. Tutto a tempo reale (dt non rallentato). */
    const k=1-Math.exp(-4*dt),kz=1-Math.exp(-2.5*dt);
    for(const v of this.view){const c=v.c;
      v.camX+=(c.x+c.vx*.42-v.camX)*k;v.camY+=(c.y+c.vy*.42-v.camY)*k;
      if(S.state==='race'&&!c.done&&!c.dead&&!MOTO.matches){const s=Math.min(1.2,Math.hypot(c.vx,c.vy)/MAXS);v.zk+=(1-.1*s-v.punch-v.zk)*kz;v.cam.setZoom(v.zoom*v.zk)}
      v.punch*=Math.exp(-3*dt);
      let ox=0,oy=0;
      if(v.trauma>0){v.trauma=Math.max(0,v.trauma-1.6*dt);v.tt+=dt*30;const sh=v.trauma*v.trauma*Math.min(v.cam.width,v.cam.height)*.04/v.cam.zoom;
        ox=sh*Math.sin(v.tt*1.7);oy=sh*Math.sin(v.tt*2.3+1)}
      v.cam.centerOn(v.camX+ox,v.camY+oy)}
    if(this.pioggia){const v=this.view[0],solo=this.view.length===1&&!MOTO.matches;this.pioT=(this.pioT||0)+dt;
      this.pioggia.setTilePosition(this.pioT*(MOTO.matches?60:190)+(solo?v.camX*v.cam.zoom:0),-this.pioT*(MOTO.matches?270:860)+(solo?v.camY*v.cam.zoom:0));Suoni.pioggia(this.shown?0:1)}
    Suoni.aggiorna(this.view.map(v=>v.c),S.state!=='count'&&!this.shown);
    /* arrivati i primi tre la gara è chiusa per tutti (sim.js): un attimo per leggere il banner, poi i risultati */
    if(S.state==='fine'){this.endT+=dt;if(this.endT>1.8&&!this.shown)this.showResults()}
    this.hud();
  }
  /* pannello di gara: ogni valore si scrive nella pagina solo quando cambia (60 scritture al secondo per niente pesano su telefoni e TV) */
  hud(){
    const S=this.sim,tot=S.cars.length;
    for(const v of this.view){const c=v.c,h=v.hud,k=h.k||(h.k={});
      const put=(n,x,f)=>{if(k[n]!==x){k[n]=x;f(x)}};
      put('pos',c.rank+'/'+tot,()=>{h.pos.textContent=c.rank+'°';const sm=document.createElement('small');sm.textContent='/'+tot;h.pos.append(sm)});
      if(S.arena){const r=Math.ceil(S.resta()),p=S.cars.find(o=>o.rank===1);
        put('ar',true,()=>h.el.classList.add('arena'));
        put('lap',c.kills,x=>h.lap.textContent='Uccisioni '+x);
        put('time',(r/60|0)+':'+String(r%60).padStart(2,'0'),x=>h.time.textContent=x);
        put('fretta',r<=30,x=>h.time.classList.toggle('fretta',x));
        put('best',p&&p!==c&&p.kills?'In testa '+p.nome+' · '+p.kills:p===c&&c.kills?'Sei in testa!':'',x=>h.best.textContent=x);
        this.frecce(v)}
      else{
      put('lap',Math.min(S.laps,c.lap+1)+'/'+S.laps,x=>h.lap.textContent='Giro '+x);
      put('time',fmt(S.raceT),x=>h.time.textContent=x);
      put('best',c.best,x=>h.best.textContent=x?'Giro migliore '+fmt(x):'Giro migliore --')}
      put('spd',Math.round(Math.hypot(c.vx,c.vy)*.5),x=>h.spd.textContent=x);
      const r=c.hp/c.hpMax;
      put('hp',Math.max(0,Math.round(r*200)/2),x=>h.hp.style.width=x+'%');
      put('hpc',r<.25?'#ff3b3b':r<.5?'#ffb347':'#57d26b',x=>h.hp.style.background=x);
      put('cn',c.coins,x=>h.cn.textContent=x);
      put('arma',c.arma,x=>icona(h.secIco.getContext('2d'),x));
      const w=armaBar(c);
      put('sec',Math.round(w.v*200)/2,x=>h.secBar.style.width=x+'%');
      put('secc',w.col,x=>h.secBar.style.background=x);
      put('over',!!c.over,x=>h.sec.classList.toggle('over',x));
      const ok=c.ult>=1;
      put('ult',Math.round(c.ult*200)/2,x=>h.ub.style.width=x+'%');
      const tasto=v.ctrl in PAD&&Controller.attivo(PAD[v.ctrl])?'premi Y':tastoMossa(v.ctrl);
      put('carica',ok,x=>x&&Suoni.pronta());
      put('ok',ok?tasto:'',x=>{h.ult.classList.toggle('pronta',!!x);h.un.textContent=c.k.u+(x?' · '+x:'')});
      put('fog',c.fx.blind>0?Math.round(Math.min(1,c.fx.blind/.4)*70)/100:0,x=>h.fog.style.opacity=x);
      put('tilt',c.fx.tilt>0,x=>h.gl.classList.toggle('on',x));
      put('contro',!!c.contro&&!this.shown,x=>h.contro.hidden=!x);
      if(v===this.view[0]&&v.ctrl==='solo'){put('tu',Math.round(c.ult*200)/2,x=>touchUlt.style.setProperty('--u',x+'%'));put('tok',ok,x=>touchUlt.classList.toggle('pronta',x))}}
    /* minimappa: il tracciato si disegna una volta su una tela a parte, a ogni fotogramma solo le auto */
    const m=$('mini'),mc=m.getContext('2d'),mw=m.width,mh=m.height,{s,ox,oy}=T.minimap(m,mw,mh);
    if(!this.miniBg||this.miniBg.width!==mw||this.miniBg.height!==mh){const b=this.miniBg=document.createElement('canvas');b.width=mw;b.height=mh;const g=b.getContext('2d');disegnaMini(T.geo,g,mw,mh)}
    mc.clearRect(0,0,mw,mh);mc.drawImage(this.miniBg,0,0);
    for(const c of[...S.cars].sort((a,b)=>a.human-b.human)){mc.fillStyle='#000';mc.fillRect(ox+c.x*s-4,oy+c.y*s-4,8,8);mc.fillStyle=c.k.ui;mc.fillRect(ox+c.x*s-3,oy+c.y*s-3,6,6)}
  }

  showResults(){
    Musica.pausa(true);Suoni.silenzio();
    this.shown=true;const S=this.sim,r=S.results(),humans=S.cars.filter(c=>c.human);
    const first=humans.length===1?humans[0]:null;
    const pos=first&&r.indexOf(first)+1;
    const esito=c=>S.arena?c.kills+(c.kills===1?' uccisione':' uccisioni')+' · '+c.morti+(c.morti===1?' morte':' morti'):c.done?fmt(c.ft):'non arrivato';
    $('endTitle').textContent=first?(pos===1?'HAI VINTO!':S.arena?'TEMPO SCADUTO: SEI '+pos+'°':first.done?'SEI ARRIVATO '+pos+'°':'GARA FINITA: SEI '+pos+'°'):'VINCE '+r[0].nome.toUpperCase()+'!';
    const pod=$('podio');pod.innerHTML='';
    [1,0,2].forEach(i=>{const c=r[i];if(!c)return;const g=document.createElement('div');g.className='gradino g'+(i+1);
      const im=document.createElement('img');im.className='px';im.src=c.k.face;im.alt='';
      const nm=document.createElement('span');nm.className='nm';nm.textContent=c.nome;
      const tm=document.createElement('span');tm.className='tm';tm.textContent=(c.nome!==c.k.p?c.k.p+' · ':'')+esito(c);
      const bl=document.createElement('div');bl.className='blocco';bl.textContent=i+1;
      g.append(im,nm,tm,bl);pod.append(g)});
    const ol=$('rank');ol.innerHTML='';
    r.forEach((c,i)=>{if(i<3)return;const li=document.createElement('li');if(c.human)li.className='me';
      const n=document.createElement('span');n.className='n';n.textContent=(i+1)+'°';
      const im=document.createElement('img');im.className='px';im.src=c.k.face;im.alt='';
      const nm=document.createElement('span');nm.textContent=c.nome;
      const tt=document.createElement('span');tt.className='t';tt.textContent=esito(c);
      li.append(n,im,nm,tt);ol.append(li)});
    $('endCoins').textContent='';
    humans.forEach(c=>{const pos=r.indexOf(c),bonus=BONUS[pos]||3,tot=c.coins+bonus,d=document.createElement('div');$('endCoins').append(d);
      if(c.id===cfg.saveFor){d.textContent=c.nome+': '+c.coins+' raccolte + '+bonus+' piazzamento = '+tot+' …';
        Store.add(tot).then(()=>d.textContent=c.nome+': '+c.coins+' raccolte + '+bonus+' piazzamento = '+tot+' (totale '+Store.data.monete+(Store.online?', salvate online':'')+')').catch(e=>d.textContent=c.nome+': '+tot+' monete, errore nel salvataggio: '+e.message)}
      else d.textContent=c.nome+': '+tot+' monete'+(cfg.tv?'':' (ospite, non salvate)')});
    if(cfg.tv){const d=document.createElement('div');d.className='nota';d.textContent='Salvate sul telefono di ognuno.';$('endCoins').append(d)}
    mostra('endOv',true);
    if(cfg.onFine)cfg.onFine(S,r);
  }
}
/* barra dell'arma: calore per le mitragliatrici, ricarica per le altre */
export function armaBar(c){if(c.pri)return{v:c.heat,col:c.over?'#ff3b3b':'#ffb347'};const r=1-Math.max(0,c.secT)/(CD[c.sec]*(T.geo.arena?ARMI_ARENA[c.sec].cd:1));return{v:r,col:r<1?'#6f7a99':'#6fb1ff'}}
function fmt(t){const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2)}

/* scritta sul pannello della mossa pronta: il tasto scelto dal giocatore (sul telefono c'è il pulsante MOSSA) */
function tastoMossa(ctrl){if(!(ctrl in PAD)||(ctrl==='solo'&&TOUCH))return'PRONTA';const t=Tasti.primo(ctrl,'ult');return t?'premi '+t:'PRONTA'}
const touchUlt=document.querySelector('.touch .ult');
export const Gara=api;
