// FitFlow public-only cache: never store authenticated screens, health data or API responses.
const CACHE='fitflow-public-v1.4';
const PUBLIC=['/offline.html','/fitflow-icon.svg','/icons/icon-192.png','/icons/icon-512.png'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PUBLIC)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('fitflow-public-')&&x!==CACHE).map(x=>caches.delete(x)))),self.clients.claim()]));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).catch(()=>caches.match('/offline.html')));
  return;
 }
 const url=new URL(request.url);
 if(PUBLIC.includes(url.pathname))event.respondWith(caches.match(request).then(hit=>hit||fetch(request)));
});
