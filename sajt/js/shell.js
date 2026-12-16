/* ZAGLAVLJE I RUTE
   Stranice su .view[data-page]. Gornji meni = stranice, drugi red (secnav) = sekcije
   trenutne stranice, pravljen iz [data-nav], pa uvek odgovara stvarnim sekcijama.
   Aktivna sekcija se ističe pri skrolu. Engleska stranica menja jezik zaglavlja. */
{
const $=id=>document.getElementById(id);
const views=[...document.querySelectorAll('.view')];
const byPage=Object.fromEntries(views.map(v=>[v.dataset.page,v]));
const foot=$('kontakt'),mainEl=$('main');
let cur=null,secs=[];

/* jezik: elementi sa data-en menjaju tekst, data-en-label menja aria-label */
const langEls=[...document.querySelectorAll('[data-en]')];
for(const el of langEls)el.dataset.sr=el.textContent;
const labEls=[...document.querySelectorAll('[data-en-label]')];
for(const el of labEls)el.dataset.srLabel=el.getAttribute('aria-label');
function setLang(en){
  document.documentElement.lang=en?'en':'sr-Latn';
  for(const el of langEls)el.textContent=en?el.dataset.en:el.dataset.sr;
  for(const el of labEls)el.setAttribute('aria-label',en?el.dataset.enLabel:el.dataset.srLabel);
  const l=$('lang');l.textContent=en?'Srpski':'English';l.href=en?'#pocetna':'#en';l.lang=en?'sr-Latn':'en';l.hreflang=en?'sr':'en';
  const c=$('hdrCta');c.textContent=en?'Register':'Registracija';c.href=en?'#en-fees':'#registracija';
  $('secnavL').textContent=en?'On this page':'Na ovoj stranici';
  $('secnav').setAttribute('aria-label',en?'Sections on this page':'Sekcije na ovoj stranici');
  $('mb').setAttribute('aria-label',en?'Menu':'Meni');
}

/* bočni meni za uže ekrane: iste stranice kao gore, plus arhiva i jezik */
const sn=$('sn'),ov=$('snov'),mb=$('mb');
function buildSide(en){
  const items=[...document.querySelectorAll('#nav a')].map(a=>[a.getAttribute('href'),a.textContent,a.dataset.page]);
  items.push(['#arhiva',en?'Archive':'Arhiva','arhiva'],[en?'#pocetna':'#en',en?'Srpski':'English',en?'pocetna':'en']);
  $('snList').innerHTML=items.map(([h,t,p])=>`<li class="cds--side-nav__item"><a class="cds--side-nav__link" href="${h}"${p===cur.dataset.page?' aria-current="page"':''}><span class="cds--side-nav__link-text">${t}</span></a></li>`).join('');
}
const menu=o=>{sn.classList.toggle('cds--side-nav--expanded',o);ov.classList.toggle('cds--side-nav__overlay-active',o);mb.setAttribute('aria-expanded',o);mb.classList.toggle('cds--header__action--active',o)};
mb.addEventListener('click',()=>menu(!sn.classList.contains('cds--side-nav--expanded')));
ov.addEventListener('click',()=>menu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sn.classList.contains('cds--side-nav--expanded')){menu(false);mb.focus()}});

/* drugi red menija: sekcije stranice */
function buildSec(en){
  secs=[...cur.querySelectorAll('[data-nav]'),foot];
  $('secnavList').innerHTML=secs.map(s=>`<li><a class="secnav__a" href="#${s.id}">${en&&s.dataset.navEn?s.dataset.navEn:s.dataset.nav}</a></li>`).join('');
}
$('secnavList').addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a)return;
  if(a.getAttribute('href')===location.hash){e.preventDefault();glide($(a.getAttribute('href').slice(1)))}
});

/* SEO: naslov, opis i canonical prate stranicu. Podaci su u <script type="application/json"
   id="seo-stranice"> (pravi ih alati/seo.py iz podaci/stranice.json), da ne postoje na dva mesta.
   Pretraživači koji ne izvršavaju JS dobijaju isto iz posebne index.html za svaku stranicu (dist/). */
const SEO=(()=>{try{return JSON.parse($('seo-stranice').textContent)}catch(e){return {}}})();
const meta=(sel,attr,val)=>{const m=document.head.querySelector(sel);if(m&&val!=null)m.setAttribute(attr,val)};
function seoHead(id){
  const s=SEO[id];
  if(!s){document.title=(id==='pocetna'?'':byPage[id].dataset.title+' · ')+'UReS/ORS 2027';return}
  document.title=s.t;
  meta('meta[name="description"]','content',s.o);
  meta('link[rel="canonical"]','href',s.u);
  meta('meta[property="og:title"]','content',s.t);
  meta('meta[property="og:description"]','content',s.o);
  meta('meta[property="og:url"]','content',s.u);
}

function show(v){
  if(cur===v)return;
  for(const x of views)x.hidden=x!==v;
  cur=v;last=null;
  const en=v.dataset.page==='en';
  setLang(en);buildSec(en);buildSide(en);
  for(const a of document.querySelectorAll('#nav a')){
    const on=a.dataset.page===v.dataset.page;
    a.classList.toggle('cds--header__menu-item--current',on);
    if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  seoHead(v.dataset.page);
  if(views.some(x=>x.dataset.shown)){v.classList.add('is-entering');v.addEventListener('animationend',()=>v.classList.remove('is-entering'),{once:true})}
  v.dataset.shown='1';
  document.dispatchEvent(new CustomEvent('view',{detail:v.dataset.page}));
}
const top0=()=>window.scrollTo({top:0,behavior:'instant'});
/* gladak skrol do sekcije na istoj stranici: trajanje raste sa razdaljinom, staje čim korisnik sam skroluje */
let gl8=0;
const jump=el=>el===foot?window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}):el.scrollIntoView({behavior:'instant'});
function glide(el){
  cancelAnimationFrame(gl8);
  if(calmM.matches){jump(el);return}
  const pad=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
  const max=document.documentElement.scrollHeight-innerHeight;
  /* futer koji se otkriva stoji zalepljen za dno ekrana, pa je njegov cilj kraj stranice */
  const from=scrollY,to=el===foot?max:el===document.body?0:Math.max(0,Math.min(max,el.getBoundingClientRect().top+from-pad));
  const d=to-from;if(Math.abs(d)<2)return;
  const ms=Math.min(1300,480+Math.abs(d)*.22),b=performance.now();
  const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  const stop=()=>{cancelAnimationFrame(gl8);for(const t of ['wheel','touchstart','keydown'])removeEventListener(t,stop)};
  for(const t of ['wheel','touchstart','keydown'])addEventListener(t,stop,{passive:true,once:true});
  (function tick(){const x=Math.min(1,(performance.now()-b)/ms);window.scrollTo({top:from+d*ease(x),behavior:'instant'});if(x<1)gl8=requestAnimationFrame(tick);else stop()})();
}
/* ruta → stranica i šta uraditi kad se pokaže */
/* početna stranica bez # u adresi: html[data-start] (dist/program/index.html → "program"),
   inače putanja (/program/), inače naslovna */
const START=(()=>{const d=document.documentElement.dataset.start;if(d&&byPage[d])return d;
  const p=location.pathname.split('/').filter(Boolean)[0];return p&&byPage[p]?p:'pocetna'})();
function resolve(h){
  if(!h)return [byPage[START],top0];
  if(h==='pocetna')return [byPage.pocetna,top0];
  if(byPage[h])return [byPage[h],top0];
  if(/^program-\d$/.test(h))return [byPage.program,()=>{K.showDay(+h.slice(8));top0()}];
  if(/^moj(-s\d+)+$/.test(h))return [byPage.program,()=>{window.RS&&RS.shared(h.split('-').slice(1));top0()}];
  const el=$(h);
  if(el)return [el.closest('.view')||cur,()=>{if(el.classList.contains('cds--accordion__item'))K.openAcc(el,true);const same=(el.closest('.view')||cur)===cur&&!!cur;requestAnimationFrame(()=>same?glide(el):jump(el))}];
  return [byPage.pocetna,top0];
}

/* PRELAZ IZMEĐU STRANICA: „Plima“ (js/prelaz.js). Tamnoplavi list sa mekom zatalasanom ivicom
   podigne se odozdo, na njemu se kratko pojavi naslov nove stranice, pa list ode naviše.
   Stranica se menja dok je ekran prekriven. Ispod zaglavlja je, pa meni ostaje vidljiv.
   Bez WebGL-a ostaje obična zavesa (.veil--plain), a uz prefers-reduced-motion nema prelaza. */
const calmM=matchMedia('(prefers-reduced-motion: reduce)');
const veil=document.createElement('div');veil.className='veil veil--plain';veil.setAttribute('aria-hidden','true');
document.body.appendChild(veil);
let busy=null;
const replay=v=>{for(const el of v.querySelectorAll('.hero .rise')){el.style.animation='none';void el.offsetWidth;el.style.animation=''}window.Naslovi&&Naslovi.play(v)};
async function swap(v,act){
  const go=()=>{show(v);v.classList.remove('is-entering');act();menu(false);spy()};
  if(window.Prelaz&&Prelaz.ok){
    try{
      await Prelaz.run({kicker:String(views.indexOf(v)+1).padStart(2,'0')+' / UReS/ORS 2027',title:v.dataset.title,covered:go,opening:()=>replay(v)});
      return;
    }catch(e){Prelaz.stop();if(cur!==v)go();return}
  }
  const cover=veil.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:420,easing:'cubic-bezier(.7,0,.3,1)',fill:'forwards'});
  veil.classList.add('is-on');
  await cover.finished.catch(()=>{});
  go();replay(v);
  await new Promise(r=>setTimeout(r,90));
  const lift=veil.animate([{transform:'translateY(0)'},{transform:'translateY(-100%)'}],{duration:620,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'});
  await lift.finished.catch(()=>{});
  veil.classList.remove('is-on');cover.cancel();lift.cancel();
}
function route(){
  cancelAnimationFrame(gl8);
  const [v,act]=resolve(decodeURIComponent(location.hash.slice(1)));
  if(cur&&v!==cur&&!calmM.matches&&veil.animate&&!busy){busy=swap(v,act).finally(()=>{busy=null});return}
  if(busy){busy.then(route);return}
  show(v);act();menu(false);spy();
}

/* aktivna sekcija: poslednja čiji je vrh prešao liniju ispod zaglavlja */
const bar=$('secnavList');
let spyT=0,last=null;
function spy(){
  spyT=0;
  const line=$('secnav').getBoundingClientRect().bottom+innerHeight*.2;
  const end=innerHeight+scrollY>=document.documentElement.scrollHeight-4;
  let act=null;
  for(const s of secs)if((s===foot?mainEl.getBoundingClientRect().bottom:s.getBoundingClientRect().top)<=line)act=s;
  if(end)act=secs[secs.length-1];
  if(act===last)return;last=act;
  for(const a of bar.querySelectorAll('a')){
    const on=act&&a.getAttribute('href')==='#'+act.id;
    a.classList.toggle('is-active',on);
    if(on){a.setAttribute('aria-current','true');
      const l=a.offsetLeft-bar.offsetLeft,r=l+a.offsetWidth;
      if(l<bar.scrollLeft||r>bar.scrollLeft+bar.clientWidth)bar.scrollTo({left:l-24,behavior:'smooth'})}
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',()=>{if(!spyT)spyT=requestAnimationFrame(spy)},{passive:true});
/* traka napretka čitanja stranice, na dnu menija sekcija */
const pbar=document.createElement('span');pbar.className='secnav__bar';pbar.setAttribute('aria-hidden','true');$('secnav').appendChild(pbar);
let pT=0;const prog=()=>{pT=0;const m=document.documentElement.scrollHeight-innerHeight;pbar.style.setProperty('--p',m>0?Math.min(1,scrollY/m).toFixed(4):0)};
addEventListener('scroll',()=>{if(!pT)pT=requestAnimationFrame(prog)},{passive:true});addEventListener('resize',prog);document.addEventListener('view',()=>requestAnimationFrame(prog));
addEventListener('resize',()=>{last=null;spy()});

/* plutajuće zaglavlje: jača senka kad se stranica pomeri */
const hdr=$('hdr');const hs=()=>{const s=scrollY>8;hdr.classList.toggle('is-scrolled',s);$('secnav').classList.toggle('is-scrolled',s)};hs();addEventListener('scroll',hs,{passive:true});

/* ulazak sadržaja na podstranicama (isti pokret kao na naslovnoj; ne radi uz prefers-reduced-motion) */
if(document.documentElement.classList.contains('rv')&&'IntersectionObserver' in window){
  const sel='.view:not(#v-home) :is(.sec-head,.rows > .row,.pl,.route,.hotel,.award,.bars,.flow li,.outcomes li,.maps,.floor,.boards > div,.dl li,.mine,.wiz,.hero-facts)';
  const els=[...document.querySelectorAll(sel)].filter(e=>!e.hasAttribute('data-rv'));
  const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}},{rootMargin:'0px 0px -6% 0px'});
  els.forEach((e,i)=>{e.setAttribute('data-rv','');const sib=[...e.parentElement.children].indexOf(e);e.style.setProperty('--i',sib%4);io.observe(e)});
  document.addEventListener('view',()=>setTimeout(()=>{for(const e of els)if(!e.classList.contains('in')&&e.getBoundingClientRect().top<innerHeight&&e.offsetParent)e.classList.add('in')},700));
}
/* futer koji se otkriva: samo kad ceo staje na ekran; --fp (0→1) je udeo otkrivenog futera */
{
  const root=document.documentElement,mark=$('footMark');
  if(mark){let k=0;const wrap=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3){const f=document.createDocumentFragment();for(const ch of c.textContent){if(ch===' '){f.append(' ');continue}const sp=document.createElement('span');sp.textContent=ch;sp.style.setProperty('--k',k++);f.append(sp)}c.replaceWith(f)}else wrap(c)}};wrap(mark)}
  let on=false,t=0;
  const prog=()=>{t=0;if(!on)return;const h=foot.offsetHeight,p=Math.max(0,Math.min(1,(innerHeight-mainEl.getBoundingClientRect().bottom)/h));foot.style.setProperty('--fp',p.toFixed(3))};
  const fit=()=>{const lb=cur&&cur.lastElementChild,join=!!lb&&lb.classList.contains('grad-band');
    root.classList.toggle('foot-join',join);if(join)foot.style.setProperty('--up',lb.offsetHeight+'px');else foot.style.removeProperty('--up');
    const ok=!join&&foot.offsetHeight<=innerHeight;if(ok!==on){on=ok;root.classList.toggle('reveal',on);if(!on)foot.style.removeProperty('--fp')}prog()};
  addEventListener('scroll',()=>{if(on&&!t)t=requestAnimationFrame(prog)},{passive:true});
  addEventListener('resize',fit);document.addEventListener('view',()=>requestAnimationFrame(fit));
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  fit();
  const up=$('toTop');if(up)up.addEventListener('click',()=>glide(document.body));
}
window.addEventListener('hashchange',route);
route();
}
