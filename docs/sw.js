/* Service worker di CiotolaRacing: permette di installare il gioco come app.
   Prima prova la rete (così prendi sempre l'ultima versione), se non c'è usa la copia salvata. */
const CACHE='ciotola-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(k=>k.put(r,c))}return res}).catch(()=>caches.match(r)));
});
