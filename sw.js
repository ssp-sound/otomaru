// Otomaru offline support
const CACHE='otomaru-v5';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // sound library: always from the network (not saved here; added sounds are kept inside the app)
  if(u.pathname.includes("/lib/")||u.pathname.includes("/guide/"))return;
  // the app page: try the network first (to get updates), fall back to the saved copy when offline
  if(r.mode==='navigate'||(u.origin===location.origin&&/\/(index\.html)?$/.test(u.pathname))){
    e.respondWith(timeout(fetch(r),4000).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(ca=>ca.put('index.html',c))}return res})
      .catch(()=>caches.match('index.html').then(m=>m||caches.match('./'))));return}
  // icons, manifest and web fonts: saved copy first
  if(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(CACHE).then(ca=>ca.put(r,c))}return res})))}
});
