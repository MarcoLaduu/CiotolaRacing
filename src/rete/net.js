/* Rete: stanza con codice (Supabase Realtime per incontrarsi) + collegamento diretto WebRTC tra i dispositivi.
   Se il collegamento diretto non riesce, i messaggi passano comunque dal canale della stanza (più lento). */
import {sb,serverSu,erroreServer} from './online.js';

/* STUN (gratis, Google) per trovarsi + TURN Metered (piano gratuito) come ponte quando il collegamento diretto è bloccato */
const TURN={username:'5ef30ddda04f32b06469cd0a',credential:'GPB8GSyToJaU/0nE'};
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.relay.metered.ca:80'},
  {urls:['turn:standard.relay.metered.ca:80','turn:standard.relay.metered.ca:80?transport=tcp','turn:standard.relay.metered.ca:443','turns:standard.relay.metered.ca:443?transport=tcp'],...TURN}];
export function aggiungiTurn(servers){for(const s of servers)ICE.push(s)}
export const rid=()=>Math.random().toString(36).slice(2,10);
export function nuovoCodice(){const L='ABCDEFGHJKLMNPQRSTUVWXYZ';let s='';for(let i=0;i<4;i++)s+=L[Math.random()*L.length|0];return s}

class Emitter{constructor(){this.h={}}on(e,f){(this.h[e]=this.h[e]||[]).push(f);return this}emit(e,...a){(this.h[e]||[]).forEach(f=>{try{f(...a)}catch(err){console.error(err)}})}}

/* collegamento con un altro dispositivo */
class Peer{
  constructor(stanza,altro,iniziatore){
    this.s=stanza;this.id=altro;this.fast=null;this.safe=null;this.diretto=false;
    const pc=this.pc=new RTCPeerConnection({iceServers:ICE});
    pc.onicecandidate=e=>{if(e.candidate)stanza.bc({k:'ice',to:altro,c:e.candidate.toJSON()})};
    pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed'){this.diretto=false;stanza.emit('stato',altro,pc.connectionState)}};
    if(iniziatore){this.usa(pc.createDataChannel('veloce',{ordered:false,maxRetransmits:0}));this.usa(pc.createDataChannel('sicuro'))}
    else pc.ondatachannel=e=>this.usa(e.channel);
  }
  usa(dc){
    if(dc.label==='veloce')this.fast=dc;else this.safe=dc;
    dc.onopen=()=>{this.diretto=!!(this.safe&&this.safe.readyState==='open');if(this.diretto)this.s.emit('diretto',this.id)};
    dc.onmessage=e=>{let o;try{o=JSON.parse(e.data)}catch(_){return}this.s.emit('msg',this.id,o)};
  }
  async offerta(){const o=await this.pc.createOffer();await this.pc.setLocalDescription(o);this.s.bc({k:'offer',to:this.id,sdp:this.pc.localDescription.toJSON()})}
  async suOfferta(sdp){await this.pc.setRemoteDescription(sdp);const a=await this.pc.createAnswer();await this.pc.setLocalDescription(a);this.s.bc({k:'answer',to:this.id,sdp:this.pc.localDescription.toJSON()});this.flush()}
  async suRisposta(sdp){await this.pc.setRemoteDescription(sdp);this.flush()}
  async ice(c){if(!this.pc.remoteDescription){(this.coda=this.coda||[]).push(c);return}try{await this.pc.addIceCandidate(c)}catch(e){}}
  flush(){const q=this.coda||[];this.coda=[];q.forEach(c=>this.ice(c))}
  send(o,veloce){const dc=veloce&&this.fast&&this.fast.readyState==='open'?this.fast:this.safe;
    if(dc&&dc.readyState==='open'){try{dc.send(JSON.stringify(o));return}catch(e){}}
    if(!veloce||Math.random()<.34)this.s.bc({k:'relay',to:this.id,o})} // ripiego: messaggi via stanza (quelli veloci diradati)
  chiudi(){try{this.pc.close()}catch(e){}}
}

/* canale della stanza */
class Stanza extends Emitter{
  constructor(code,me){super();this.code=code;this.me=me||rid();this.peers=new Map();this.ch=null}
  apri(){
    return new Promise((res,rej)=>{
      /* se il server è giù lo diciamo subito, senza aspettare la scadenza */
      serverSu().then(su=>{if(!su)rej(erroreServer())});
      this.ch=sb.channel('ciotola:'+this.code,{config:{broadcast:{self:false,ack:false}}});
      this.ch.on('broadcast',{event:'m'},({payload})=>{if(payload&&(payload.to===this.me||payload.to==='*'||(payload.to==='host'&&this.isHost)))this.rx(payload)});
      const t=setTimeout(()=>rej(new Error('Connessione alla stanza scaduta')),12000);
      this.ch.subscribe(st=>{if(st==='SUBSCRIBED'){clearTimeout(t);res()}else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){clearTimeout(t);rej(new Error('Stanza non raggiungibile ('+st+')'))}});
    });
  }
  bc(p){if(this.ch)this.ch.send({type:'broadcast',event:'m',payload:{...p,from:this.me}})}
  async rx(p){
    const P=this.peers.get(p.from);
    if(p.k==='relay'){this.emit('msg',p.from,p.o);return}
    if(p.k==='ice'){if(P)P.ice(p.c);return}
    if(p.k==='answer'){if(P)await P.suRisposta(p.sdp);return}
    this.rx2(p,P);
  }
  rx2(){}
  send(id,o,veloce){const P=this.peers.get(id);if(P)P.send(o,veloce)}
  sendAll(o,veloce){for(const P of this.peers.values())P.send(o,veloce)}
  chiudi(){for(const P of this.peers.values())P.chiudi();this.peers.clear();if(this.ch){try{sb.removeChannel(this.ch)}catch(e){}this.ch=null}}
}

/* chi apre la stanza (TV o giocatore che ospita) */
export class Host extends Stanza{
  constructor(code){super(code,'host-'+rid());this.isHost=true}
  async rx2(p){
    if(p.k==='ciao'){
      const old=this.peers.get(p.from);if(old){if(old.diretto)return;old.chiudi()}
      const P=new Peer(this,p.from,true);this.peers.set(p.from,P);this.emit('entra',p.from,p.info||{});
      try{await P.offerta()}catch(e){console.error(e)}
    }
    else if(p.k==='bye'){const P=this.peers.get(p.from);if(P)P.chiudi();this.peers.delete(p.from);this.emit('esce',p.from)}
  }
}

/* chi entra nella stanza (telefono controller o giocatore) */
export class Ospite extends Stanza{
  constructor(code,me){super(code,me);this.host=null;this.isHost=false}
  async entra(info){
    await this.apri();
    const bussa=()=>{if(!this.host||!this.peers.get(this.host)||!this.peers.get(this.host).diretto)this.bc({k:'ciao',to:'host',info})};
    bussa();this.timer=setInterval(bussa,2500);
  }
  async rx2(p){
    if(p.k==='offer'){this.host=p.from;const old=this.peers.get(p.from);if(old)old.chiudi();const P=new Peer(this,p.from,false);this.peers.set(p.from,P);await P.suOfferta(p.sdp);this.emit('collegato',p.from)}
  }
  invia(o,veloce){if(this.host)this.send(this.host,o,veloce);else if(!veloce)this.bc({k:'relay',to:'host',o})}
  chiudi(){clearInterval(this.timer);this.bc({k:'bye',to:'host'});super.chiudi()}
}
