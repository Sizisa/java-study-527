const name='shiti-VERSION',files=FILES
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(['/',...files.filter(x=>!/^\/data\/\d/.test(x))])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('shiti-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET')return
 e.respondWith((async()=>{const c=await caches.open(name),hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit
 const r=await fetch(e.request);if(r.ok&&files.includes(u.pathname))await c.put(e.request,r.clone());return r})())})
self.addEventListener('message',e=>{if(e.data==='save')e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>e.source.postMessage('ok')).catch(()=>e.source.postMessage('failed')))})
