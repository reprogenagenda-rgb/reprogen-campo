const cache='rp-ciclo-v2-12',files=['./','index.html','central.html','app.css','app.js','lote.js','modelo.xlsx','manifest.webmanifest','icon192.png','icon512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rp-ciclo-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.some(f=>new URL(f,self.registration.scope).href===e.request.url))return
 e.respondWith(caches.open(cache).then(async c=>await c.match(e.request)||fetch(e.request)))
})
