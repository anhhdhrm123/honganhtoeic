/* Giữ khung app trên máy để mở nhanh và mở được khi mất mạng. Dữ liệu học không đi qua đây. */
const V='khung-1855867306',SHELL=["./","pro.css?v=49ff6607b3","js/config.js?v=7b48aae470","js/app.js?v=261ae26d69","js/lib/three.min.js","js/lib/OrbitControls.js","logo.webp","img/sen.webp?v=1c92a2","img/sen-nho.webp?v=fc4e3f","img/dem.webp?v=21dc76","img/co-canh.webp?v=4739bf","img/dam0.webp?v=4289e4","img/co.webp?v=6c3907","img/co-nho.webp?v=6b123a","img/icon.svg?v=76a959","manifest.webmanifest"],TIENG='tieng',THEM='them';
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('khung-')&&k!==V)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('message',e=>{if(e.data==='doi')self.skipWaiting();});
const giu=async(ten,req)=>{const c=await caches.open(ten),co=await c.match(req);if(co)return co;const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone()).catch(()=>{});return r;};
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(q.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(V);try{const r=await Promise.race([fetch(q),new Promise((_,no)=>setTimeout(no,3500))]);return r;}catch(x){return(await c.match('./'))||fetch(q);}})());return;}
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(giu(THEM,q));return;}
  if(u.origin!==location.origin)return;
  if(u.pathname.includes('/aud/')){if(q.headers.has('range'))return;e.respondWith((async()=>{const c=await caches.open(TIENG),co=await c.match(q);if(co)return co;const r=await fetch(q);if(r.status===200){const cu=u.pathname;for(const k of await c.keys())if(new URL(k.url).pathname===cu)await c.delete(k);c.put(q,r.clone()).catch(()=>{});}return r;})());return;}
  e.respondWith((async()=>{const c=await caches.open(V),co=await c.match(q);return co||giu(THEM,q);})());
});
