const CACHE="mi-tambo-cache-v8";
const FILES=["./","./index.html","./style.css","./app.js","./manifest.json","./icon.svg","./icon-192.png","./icon-512.png","./apple-touch-icon.png"];
self.addEventListener("install",event=>{
 self.skipWaiting();
 event.waitUntil(caches.open(CACHE).then(cache=>Promise.all(FILES.map(f=>cache.add(f).catch(()=>{})))));
});
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Intenta internet hasta 3 segundos; si no hay señal o es lenta, usa lo guardado en el teléfono.
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET")return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const saved=()=>cache.match(req,{ignoreSearch:true});
  try{
   const res=await Promise.race([fetch(req),new Promise((_,rej)=>setTimeout(()=>rej(new Error("lento")),3000))]);
   if(res&&(res.ok||res.type==="opaque"))cache.put(req,res.clone()).catch(()=>{});
   return res;
  }catch{
   const c=await saved();
   if(c)return c;
   if(req.mode==="navigate"){const i=await cache.match("./index.html");if(i)return i}
   return new Response("",{status:504});
  }
 })());
});
