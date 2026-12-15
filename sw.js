const key='gus-looper-1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./save.js','./app.webmanifest','./icon.png'])))
self.onfetch=e=>{
 if(!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request))))
}
