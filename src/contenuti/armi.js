/* Armi: dati, icone in pixel art e salvataggio del garage */
import {pat} from './auto.js';

export const ARMI=[
 {id:'leggera',slot:'pri',n:'Mitragliatrice leggera',d:"L'arma di base: tanti colpi, poco danno. Si surriscalda.",p:0,dmg:'4 a colpo',cd:'raffica'},
 {id:'pesante',slot:'pri',n:'Mitragliatrice pesante',d:'Colpi più pesanti e più veloci, ma scalda prima.',p:120,dmg:'6 a colpo',cd:'raffica'},
 {id:'pompa',slot:'sec',n:'Fucile a pompa',d:'Una rosa di 7 pallettoni: devastante da vicino, inutile da lontano.',p:40,dmg:'7 × 5',cd:'0,8 s'},
 {id:'mine',slot:'sec',n:'Mine',d:'Le lasci dietro di te: esplodono quando qualcuno ci passa sopra.',p:60,dmg:'45',cd:'1,4 s'},
 {id:'chiodi',slot:'sec',n:'Chiodi',d:'Una striscia chiodata: chi ci passa fora le gomme e sbanda.',p:70,dmg:'8 + sbandata',cd:'4 s'},
 {id:'molotov',slot:'sec',n:'Molotov',d:'La lanci davanti: lascia una pozza di fuoco che brucia chi ci entra.',p:90,dmg:'20 al secondo',cd:'3 s'},
 {id:'granate',slot:'sec',n:'Lanciagranate',d:'Tiro ad arco che scavalca le auto ed esplode dove cade.',p:150,dmg:'42 ad area',cd:'2,2 s'},
 {id:'razzi',slot:'sec',n:'Lanciarazzi',d:'Il colpo più potente: segue il bersaglio davanti, con scia di fumo. Ricarica lenta.',p:220,dmg:'60 ad area',cd:'3,5 s'},
];
export const ARMA=Object.fromEntries(ARMI.map(a=>[a.id,a]));

/* icone 32x20 */
const ICO={
 leggera:{m:['................................','................................','................................','................................','.......gggggggggg...............','......gGGGGGGGGGGgkkkkkkkkkkk....','......gGGGGGGGGGGgkkkkkkkkkkkk...','......gggggggggggg...............','.......gg..kk....................','.......gg..kk....................','.......gg........................','......ggg........................'],c:{g:'#5a6168',G:'#9aa1a8',k:'#2b2b30'}},
 pesante:{m:['................................','................................','...........yyyyyy...............','....ggggggggggggggg..............','...gGGGGGGGGGGGGGGGgkkkkkkkkkkkk.','...gGGGGGGGGGGGGGGGgkkkkkkkkkkkkk','...gggggggggggggggg.kkkkkkkkkkkkk','....gg.yy.yy.yy...g..............','....gg.yy.yy.yy..................','....gg..yy.yy....................','...ggg...........................'],c:{g:'#3a3f45',G:'#6d747c',k:'#1d1d22',y:'#d4a017'}},
 pompa:{m:['................................','................................','................................','................................','bbbbbb..........................','bbbbbbbbgggggggggggggggggggggggk','.bbbbbbbGGGGGGGGGGGGGGGGGGGGGGGk','..bbbbbbgggggggggggggggggggggggk','.......bbbb.....bbbbbb..........','........bb......................'],c:{b:'#8b5a2b',g:'#5a6168',G:'#9aa1a8',k:'#222'}},
 mine:{m:['................................','................................','............kkkkkkkk............','..........kkKKKKKKKKkk..........','.........kKKKKKKKKKKKKk.........','........kKKKKKrrKKKKKKKk........','........kKKKKrRRrKKKKKKk........','........kKKKKKrrKKKKKKKk........','.........kKKKKKKKKKKKKk.........','..........kkKKKKKKKKkk..........','............kkkkkkkk............'],c:{k:'#111',K:'#3a3a40',r:'#e63946',R:'#ffb3b3'}},
 chiodi:{m:['................................','................................','................................','....s.....s.....s.....s.....s...','...sSs...sSs...sSs...sSs...sSs..','..sSSSs.sSSSs.sSSSs.sSSSs.sSSSs.','.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk','.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk'],c:{s:'#8d99ae',S:'#dfe4ea',k:'#2b2b30'}},
 molotov:{m:['..............ff................','.............fyf................','.............fyyf...............','..............ww................','..............ww................','.............gGg................','.............gGg................','............gGGGg...............','...........gGGGGGg..............','...........gGGGGGg..............','...........gGllGGg..............','...........gGllGGg..............','...........gGGGGGg..............','............ggggg...............'],c:{f:'#ff6a20',y:'#ffd23f',w:'#e9e2cf',g:'#2d6a4f',G:'#52b788',l:'#f1f1f1'}},
 granate:{m:['................................','................................','.........................ooo....','........................oOOOo...','.gggggggggggggggggggk...oOOOo...','gGGGGGGGGGGGGGGGGGGGk....ooo....','gGGGGGGGGGGGGGGGGGGGk...........','.ggggggggggggggggggg............','......bb....bb..................','......bb........................','.....bbb........................'],c:{g:'#3d5a40',G:'#6a8f5e',k:'#1d1d22',b:'#4a3a2a',o:'#3a4a2a',O:'#6b8a4a'}},
 razzi:{m:['................................','................................','.........................r......','............wwwwwwwwwwwwwrr.....','.....ff..wwwWWWWWWWWWWWWWWrrr...','...ffyyfffwWWWWWWWWWWWWWWWrrrr..','.....ff..wwwWWWWWWWWWWWWWWrrr...','............wwwwwwwwwwwwwrr.....','.........................r......'],c:{w:'#8d99ae',W:'#e0e5ea',r:'#d62828',f:'#ff6a20',y:'#ffe066'}},
};
export function icona(c,id){c.clearRect(0,0,32,20);const i=ICO[id];if(i)pat(c,0,(20-i.m.length)>>1,i.m,i.c)}

/* salvataggio: sul dispositivo se non hai fatto il login, online se sei collegato */
import {Account} from '../rete/online.js';
const KEY='ciotola_garage';
export const Store={
  data:{monete:0,owned:['leggera'],arma:'leggera'},online:false,nome:null,listeners:new Set(),
  on(fn){this.listeners.add(fn)},notify(){for(const fn of this.listeners)fn(this)},
  locale(){const d={monete:0,owned:['leggera'],arma:'leggera'};try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x){Object.assign(d,x);if(!x.arma)d.arma=x.sec||x.pri||'leggera';delete d.pri;delete d.sec}else d.monete=+localStorage.getItem('ciotola_monete')||0}catch(e){}if(!d.owned.includes('leggera'))d.owned.push('leggera');if(!d.owned.includes(d.arma))d.arma='leggera';return d},
  load(){if(!this.online)this.data=this.locale();return this.data},
  save(){if(!this.online)try{localStorage.setItem(KEY,JSON.stringify(this.data))}catch(e){}},
  fromProfilo(p){this.data={monete:p.monete,owned:[...p.armi],arma:p.arma||p.sec||p.pri||'leggera'};this.nome=p.nome},
  async add(n){n=Math.max(0,Math.round(n));if(this.online){this.data.monete=await Account.rpc('aggiungi_monete',{n:Math.min(150,n)})}else{this.data.monete+=n;this.save()}this.notify()},
  async buy(id){const a=ARMA[id];if(!a||this.data.owned.includes(id)||this.data.monete<a.p)return false;
    if(this.online)this.fromProfilo(await Account.rpc('compra_arma',{a:id}));
    else{this.data.monete-=a.p;this.data.owned.push(id);this.data.arma=id;this.save()}
    this.notify();return true},
  async equip(id){if(!ARMA[id]||!this.data.owned.includes(id))return;
    if(this.online)this.fromProfilo(await Account.rpc('equipaggia_arma',{a:id}));
    else{this.data.arma=id;this.save()}
    this.notify()},
};
Store.load();
/* quando fai il login uso il profilo online; la prima volta importo i progressi fatti su questo dispositivo */
Account.on(async acc=>{
  if(acc.profilo){
    let p=acc.profilo;
    if(!p.importato){const loc=Store.locale();try{p=await Account.rpc('importa_locale',{m:loc.monete,a:loc.owned});acc.profilo=p}catch(e){console.error(e)}}
    Store.online=true;Store.fromProfilo(p);
  }else{Store.online=false;Store.nome=null;Store.load()}
  Store.notify();
});
