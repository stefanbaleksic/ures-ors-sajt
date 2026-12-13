/* RAD BEZ INTERNETA (service worker)
   Osnovni fajlovi se čuvaju pri prvoj poseti; stranice idu prvo na mrežu, a bez mreže iz keša.
   Kešira samo zahteve ka istom domenu (ne tuđe adrese). U Claude pregledu (artifact) se ne pokreće.
   U dist/ alati/seo.py upisuje pravi spisak fajlova (sa ?v=heš) i novu verziju keša V. */
const V='ures27-v2';
const SHELL=['./','index.html','js/tema.js','js/data.js','js/gradient.js','js/app.js','js/pages.js','js/reg.js','js/raspored.js','js/naslovi.js','js/prelaz.js','js/shell.js','img/kongres-znak.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
/* stara verzija keša se briše čim nova preuzme */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();if(r.ok)caches.open(V).then(x=>x.put(e.request,c));return r})
    .catch(()=>caches.match(e.request).then(r=>r||caches.match(u.pathname.endsWith('/')?u.pathname:'index.html')||caches.match('/'))));
});
