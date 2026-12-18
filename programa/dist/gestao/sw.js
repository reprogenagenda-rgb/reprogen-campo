const name='rp-gestao-3b',files=['./index.html','./manifest.webmanifest','../motor.js','../app.css','../rotina.css','../rotina.js','../lote.js','../modelo.xlsx','../icon192.png','../icon512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const url=new URL(e.request.url);url.search=''
 if(url.href===self.registration.scope)url.pathname+='index.html'
 if(files.some(f=>new URL(f,self.registration.scope).href===url.href))e.respondWith(caches.open(name).then(async c=>await c.match(url.href)||fetch(e.request)))
})
