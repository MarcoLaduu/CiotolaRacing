/* Collegamento a Supabase: login con Google e profilo (monete e armi) salvato online */
import {createClient} from '@supabase/supabase-js';

export const SUPABASE_URL='https://hvfcedicobythxbyfkth.supabase.co';
export const SUPABASE_KEY='sb_publishable_Z17gsbWwnp0SIlzdICkNew_ylX-3nEY';

export const sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});

/* il server risponde? Un progetto Supabase in pausa sparisce del tutto: senza questo controllo il login finirebbe su una pagina di errore del browser */
export async function serverSu(){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{return(await fetch(SUPABASE_URL+'/auth/v1/health',{headers:{apikey:SUPABASE_KEY},signal:c.signal,cache:'no-store'})).ok}catch(e){return false}finally{clearTimeout(t)}
}
export const erroreServer=()=>new Error(navigator.onLine===false?'Sei senza internet: controlla la connessione e riprova.':'Il server del gioco non è raggiungibile. Riprova più tardi: intanto puoi giocare da solo o in 2 giocatori.');

export const Account={
  user:null,profilo:null,giu:false,listeners:new Set(),
  on(fn){this.listeners.add(fn);fn(this)},
  notify(){for(const fn of this.listeners)fn(this)},
  async login(){
    if(!await serverSu())throw erroreServer();
    const back=location.origin+location.pathname;
    const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:back}});
    if(error)throw error;
  },
  async logout(){await sb.auth.signOut();this.user=null;this.profilo=null;this.notify()},
  async carica(){
    const {data,error}=await sb.rpc('mio_profilo');
    if(error)throw error;
    this.profilo=data;this.giu=false;this.notify();return data;
  },
  async rpc(nome,args){const {data,error}=await sb.rpc(nome,args);if(error)throw error;return data},
};

/* all'avvio e a ogni cambio di sessione ricarico il profilo */
sb.auth.onAuthStateChange((_ev,session)=>{
  const u=session?session.user:null;
  if((u&&u.id)===(Account.user&&Account.user.id))return;
  Account.user=u;
  if(u)Account.carica().catch(e=>{console.error('Profilo non caricato',e);Account.giu=true;Account.notify()});
  else{Account.profilo=null;Account.notify()}
});
