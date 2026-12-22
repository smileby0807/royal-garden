const version='arizin-royal-garden-2000-v4'
const assets=['./','./index.html','./garden.js','./puzzle.js','./garden.png','./gems.png','./decor.png','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(assets.map(a=>new Request(a,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('arizin-royal-garden-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(req,{ignoreSearch:true}))||fetch(req)))
})
