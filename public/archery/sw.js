/* Archery Scorecard: keeps its own files on the phone so it opens with no signal.
   It fetches them once. A new version arrives only when this file's number changes. */
const CACHE="archery-open-v4.3-alpha";
const FILES=["./","index.html","app1.js","app2.js","app3.js","jspdf.umd.min.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","designed-by-claude.css","designed-by-claude.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{const c=n.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return n}).catch(()=>caches.match("index.html"))))});
