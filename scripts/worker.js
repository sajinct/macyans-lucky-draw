// BUILD and FILES are generated from the public landing page at build time.
const scope = self.registration.scope;
const prefix = "macyans:" + scope + ":";
const cacheName = prefix + BUILD;
const assets = new Set(FILES.map(file => new URL(file,scope).href));

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll([...assets].map(url=>new Request(url,{cache:"reload",credentials:"omit"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",event=>{
  const req=event.request;
  if(req.method!=="GET"||req.headers.has("authorization")||!req.url.startsWith(scope)) return;
  const url=new URL(req.url);
  // Never store runtime requests, query parameters, API responses or admin pages.
  if(req.mode==="navigate" && url.pathname===new URL(scope).pathname) {
    event.respondWith(fetch(req,{cache:"no-cache"}).catch(async()=>{
      const cached=await caches.match(scope,{cacheName});
      return cached || Response.error();
    }));
  } else if(assets.has(req.url) && req.url!==scope){
    event.respondWith(caches.match(req.url,{cacheName}).then(hit=>hit||fetch(req)));
  }
});
