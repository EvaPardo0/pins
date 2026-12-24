// Red primero: siempre la última versión; sin conexión, la guardada.
const N='pines-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(N).then(k=>k.put(r,c)))}return x}).catch(async()=>(await caches.open(N)).match(r).then(x=>x||Response.error())))});
