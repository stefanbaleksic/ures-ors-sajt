/* RAD BEZ INTERNETA (service worker)
   Osnovni fajlovi se čuvaju pri prvoj poseti; stranice idu prvo na mrežu, a bez mreže iz keša.
   Kešira samo zahteve ka istom domenu (ne tuđe adrese). U Claude pregledu (artifact) se ne pokreće.
   U dist/ alati/seo.py upisuje pravi spisak fajlova (sa ?v=heš) i novu verziju keša V. */
const V='ures27-a30162e676';
const SHELL=["/", "/css/sajt.d5be56627c.css", "/js/app.js?v=16a27f274b", "/js/data.js?v=44c81bf919", "/js/gradient.js?v=92b182a1b2", "/js/pages.js?v=fbeedb7a0e", "/js/podaci.js?v=9ee71d0abe", "/js/prelaz.js?v=01536655e5", "/js/raspored.js?v=7e0c0d4a3d", "/js/reg.js?v=81e25c008c", "/js/shell.js?v=41a664f990", "/js/tema.js?v=97ea77b220", "/img/kongres-znak.svg"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
/* stara verzija keša se briše čim nova preuzme */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();if(r.ok)caches.open(V).then(x=>x.put(e.request,c));return r})
    .catch(()=>caches.match(e.request).then(r=>r||caches.match(u.pathname.endsWith('/')?u.pathname:'index.html')||caches.match('/'))));
});
