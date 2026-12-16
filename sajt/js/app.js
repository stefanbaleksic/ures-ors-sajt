/* PONAŠANJE: iscrtavanje Carbon komponenti iz podataka (js/data.js), program, raspored, pokret.
   Sve je u bloku { }, da konstante ne cure u globalni prostor; spolja se vidi samo window.K.
   Šabloni u innerHTML koriste samo podatke iz data.js (urednički sadržaj). Tekst koji upiše
   posetilac (pretraga, e-mail) nikad ne ide u innerHTML, samo u .value ili textContent. */
{
/* kratice */
const $=id=>document.getElementById(id);
const ico=(n,s=16,c='')=>`<svg class="ico ${c}" width="${s}" height="${s}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* Carbon oznaka (tag) u boji vrste sesije */
const tag=(t,label)=>`<span class="cds--tag cds--tag--${TAG[t]}"><span class="cds--tag__label">${label||TY[t]}</span></span>`;
/* jedan Carbon tab za dan programa (ARIA tabs: role, aria-selected, aria-controls) */
const tab=(id,i,on,day,ctl)=>`<button class="cds--tabs__nav-item cds--tabs__nav-link${on?' cds--tabs__nav-item--selected':''}" role="tab" type="button" id="${id}${i}" aria-controls="${ctl}" aria-selected="${on}" tabindex="${on?0:-1}" data-i="${i}"><div class="cds--tabs__nav-item-label-wrapper"><span class="cds--tabs__nav-item-label">${day.d}</span></div><div class="cds--tabs__nav-item-secondary-label">${day.dt}</div></button>`;
/* označava izabrani tab i daje mu fokus u redosledu tastature (roving tabindex) */
const setTabs=(el,cur)=>{for(const b of el.children){const on=+b.dataset.i===cur;b.classList.toggle('cds--tabs__nav-item--selected',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1}};
/* strelice levo/desno menjaju tab, kao u Carbon i WAI-ARIA uzorku */
const arrows=(el,get,set,pre)=>el.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;set((get()+(e.key==='ArrowRight'?1:D.length-1))%D.length);$(pre+get()).focus()});
/* inicijali za avatar predavača („Prof. dr Gorica Ristić“ → „GR“) */
const initials=n=>n.replace(/^(Prof\.|Doc\.|Prim\.|Asist\.)?\s*dr\s*/i,'').split(' ').map(w=>w[0]).slice(0,2).join('');

/* ---------- početna: statične liste ---------- */
$('mq').innerHTML=[...TOPICS,...TOPICS].map((t,i)=>`<span${i>=TOPICS.length?' aria-hidden="true"':''}>${t}</span>`).join('');
$('tkp').addEventListener('click',e=>{const p=$('tk').classList.toggle('is-paused');e.currentTarget.setAttribute('aria-pressed',p);e.currentTarget.textContent=p?'Pokreni':'Zaustavi'});
const AUD_ICO=['steth','edu','hosp','cross','group','firm'];
$('aud').innerHTML=AUD.map((a,i)=>`<article class="pillar" data-rv data-d="${i%3}"><svg width="24" height="24" aria-hidden="true"><use href="#a-${AUD_ICO[i]}"/></svg><h3 class="h3">${a[0]}</h3><p>${a[1]}</p><a class="go" href="${a[3]}">${a[2]}${ico('arrow')}</a></article>`).join('');
$('news').innerHTML=NEWS.map((n,i)=>`<a class="cds--tile cds--tile--clickable tile-link" href="${n[4]}" data-rv data-d="${i}"><span class="helper"><time>${n[0]}</time></span><h3 class="h3">${n[1]}</h3><p>${n[2]}</p><span class="tile-link__go">${n[3]}${ico('arrow',20)}</span></a>`).join('');
$('acc').innerHTML=FAQ.map((f,i)=>`<li class="cds--accordion__item"${f[2]?` id="${f[2]}"`:''}><button type="button" class="cds--accordion__heading" aria-expanded="false" aria-controls="acc${i}">${ico('chev',16,'cds--accordion__arrow')}<div class="cds--accordion__title">${f[0]}</div></button><div class="cds--accordion__wrapper" id="acc${i}"><div class="cds--accordion__content">${f[1]}</div></div></li>`).join('');
const openAcc=(li,on)=>{li.classList.toggle('cds--accordion__item--active',on);li.querySelector('.cds--accordion__heading').setAttribute('aria-expanded',on)};
$('acc').addEventListener('click',e=>{const b=e.target.closest('.cds--accordion__heading');if(!b)return;const li=b.parentElement;openAcc(li,!li.classList.contains('cds--accordion__item--active'))});

/* plenarni predavači na početnoj: predavanja sa poznatim imenom (Prof/Doc/Prim) + strani gost */
const L=[];for(const day of D)for(const s of day.s)for(const k of (s.k||[]))if(/^(Prof|Doc|Prim)/.test(k[2])||k[0]==='PL 05')L.push(k);
$('lec').innerHTML=L.map((k,i)=>{const [who,...ins]=k[2].split(',');const known=/dr /.test(who);return `<article class="cds--tile speaker" data-rv data-d="${i%2}"><div class="speaker__head"><span class="avatar" aria-hidden="true">${known?initials(who):'EN'}</span><div><span class="cds--tag cds--tag--blue u-ms-0"><span class="cds--tag__label">${k[0]}</span></span><h3 class="h3">${k[1]}</h3><p class="speaker__who">${who}</p><p class="helper">${ins.join(',').trim()}</p></div><button type="button" class="cds--btn cds--btn--ghost cds--btn--icon-only cds--btn--md speaker__more" aria-expanded="false" aria-controls="bio${i}" aria-label="Sažetak i biografija: ${k[1]}">${ico('add',20)}</button></div><div class="speaker__bio" id="bio${i}" hidden><p class="kicker">O predavanju</p><p>[Sažetak predavanja u 3 do 4 rečenice. Stiže uz konačni program.]</p><p class="kicker">Biografija</p><p>[Zvanje, ustanova i uža oblast rada predavača.]</p></div></article>`}).join('');
/* kartica predavača: „+“ otvara sažetak i biografiju na licu mesta */
$('lec').addEventListener('click',e=>{const h=e.target.closest('.speaker__head');if(!h)return;const b=h.querySelector('.speaker__more'),on=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',on);$(b.getAttribute('aria-controls')).hidden=!on});

/* ---------- početna: program po danima (tabovi) ---------- */
let hd=0;
const DAY_ACC=['sredu','četvrtak','petak','subotu'];
$('htabs').innerHTML=D.map((day,i)=>tab('ht',i,i===0,day,'hp')).join('');
function hrender(){
setTabs($('htabs'),hd);$('hp').setAttribute('aria-labelledby','ht'+hd);
const day=D[hd];
$('hp').innerHTML=`<p class="dayrows__theme kicker">${String(hd+1).padStart(2,'0')} / ${day.d} · ${day.th}</p>`+day.s.filter(s=>s.ty!=='br').map(s=>`<div class="dayrow"><div class="dayrow__time">${s.f}</div><div><h3 class="h3">${s.h}</h3>${(s.x||s.k)?`<p>${s.x||s.k.map(k=>k[1]).join(' · ')}</p>`:''}</div><div class="dayrow__meta">${tag(s.ty)}<span>${s.r||''}</span></div></div>`).join('')+`<a class="cds--btn cds--btn--primary dayrows__more" href="#program-${hd}">Ceo program za ${DAY_ACC[hd]}${ico('arrow',16,'cds--btn__icon')}</a>`;
}
$('htabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hd=+b.dataset.i;hrender()});
arrows($('htabs'),()=>hd,v=>{hd=v;hrender()},'ht');
hrender();

/* ---------- rokovi: Carbon progress, uspravan na užim ekranima ---------- */
const pmq=matchMedia('(max-width: 66rem)'),prog=document.querySelector('.timeline .cds--progress');
const pv=()=>prog.classList.toggle('cds--progress--vertical',pmq.matches);pv();pmq.addEventListener('change',pv);

/* ---------- odbrojavanje ---------- */
const T0=new Date((window.KONGRES&&KONGRES.kongres.pocetak)||'2027-10-13T15:00:00+02:00').getTime(); /* početak iz CMS-a */
const pad=n=>String(n).padStart(2,'0');
/* svaka cifra je svoj span; kad se promeni, nova cifra sklizne odozgo (bez toga uz smanjeno kretanje) */
const cdCalm=matchMedia('(prefers-reduced-motion: reduce)');
function setNum(id,txt){
  const el=$(id);if(!el)return;
  if(el.children.length!==txt.length)el.innerHTML=[...txt].map(()=>'<span class="cd__d"></span>').join('');
  [...txt].forEach((ch,i)=>{const s=el.children[i];if(s.textContent===ch)return;const first=!s.textContent;s.textContent=ch;
    if(!first&&!cdCalm.matches&&s.animate)s.animate([{transform:'translateY(-55%)',opacity:0},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'})});
}
function tick(){let ms=Math.max(0,T0-Date.now());const d=Math.floor(ms/864e5);ms-=d*864e5;const h=Math.floor(ms/36e5);ms-=h*36e5;const m=Math.floor(ms/6e4);ms-=m*6e4;
  setNum('cdD',String(d));setNum('cdH',pad(h));setNum('cdM',pad(m));setNum('cdS',pad(Math.floor(ms/1000)))}
tick();setInterval(tick,1000);

/* ---------- stranica programa ---------- */
/* stanje stranice programa; Moj raspored se čuva u localStorage (ključ ures27mine) */
let st={day:1,ty:'all',q:'',only:false,mine:[]};
try{st.mine=JSON.parse(localStorage.getItem('ures27mine')||'[]')}catch(e){}
const save=()=>{try{localStorage.setItem('ures27mine',JSON.stringify(st.mine))}catch(e){}};
$('tabs').innerHTML=D.map((day,i)=>tab('tab',i,i===st.day,day,'list')).join('');
const types=['all','plen','usm','pos','ors'];
$('chips').innerHTML=types.map(t=>`<button type="button" class="cds--tag cds--tag--selectable cds--tag--md cds--layout--size-md" data-t="${t}" aria-pressed="false"><span class="cds--tag__label">${t==='all'?'Sve sesije':TY[t]}</span></button>`).join('');

/* lista sesija po filterima: dan, vrsta, pretraga (kroz sve dane), samo moje */
function render(){
setTabs($('tabs'),st.day);
for(const b of $('chips').children){const on=b.dataset.t===st.ty;b.setAttribute('aria-pressed',on);b.classList.toggle('cds--tag--selectable-selected',on)}
$('cnt').textContent=st.mine.length;
$('mineBtn').setAttribute('aria-pressed',st.only);
$('mineBtn').classList.toggle('cds--btn--primary',st.only);$('mineBtn').classList.toggle('cds--btn--tertiary',!st.only);
$('onlyMine').checked=st.only;
const q=st.q.trim().toLowerCase(),searching=q.length>0;
const days=searching||st.only?D.map((d,i)=>i):[st.day];
let html='',n=0;
for(const i of days){
const day=D[i];
const rows=day.s.filter(s=>{
if(s.ty==='br')return !searching&&!st.only&&st.ty==='all';
if(st.ty!=='all'&&s.ty!==st.ty&&!(st.ty==='ors'&&s.ty==='zaj'))return false;
if(st.only&&!st.mine.includes(s.id))return false;
if(q){const hay=(s.h+' '+(s.x||'')+' '+(s.k||[]).flat().join(' ')).toLowerCase();if(!hay.includes(q))return false}
return true});
if(!rows.length)continue;
n+=rows.filter(s=>s.ty!=='br').length;
html+=`<p class="day-theme"><span class="kicker">${String(i+1).padStart(2,'0')} / ${day.d}, ${day.dt}</span>Tema dana: ${day.th}</p>`+rows.map(s=>{
if(s.ty==='br')return `<div class="session session--break"><div class="session__time">${s.f}</div><h3 class="h3">${s.h}</h3></div>`;
const on=st.mine.includes(s.id);
return `<article class="session"><div class="session__time">${s.f}<span>do ${s.t}</span></div><div><div class="session__meta">${tag(s.ty)}<span>${s.r}</span></div><h3 class="h3">${s.h}</h3>${s.x?`<p class="session__desc">${s.x}</p>`:''}${s.k?`<dl class="talks">${s.k.map(k=>`<dt>${k[0]}</dt><dd><b>${k[1]}</b><span>${k[2]}</span></dd>`).join('')}</dl>`:''}</div><button type="button" class="cds--btn cds--btn--sm cds--layout--size-sm ${on?'cds--btn--primary':'cds--btn--tertiary'} add" data-id="${s.id}" aria-pressed="${on}" aria-label="${on?'Ukloni iz mog rasporeda: ':'Dodaj u moj raspored: '}${s.h}">${on?'U rasporedu':'Moj raspored'}${ico(on?'check':'add',16,'cds--btn__icon')}</button></article>`}).join('');
}
if(!n)html=`<div class="empty"><h3 class="h3">${st.only&&!st.mine.length?'Još niste dodali nijednu sesiju':'Nema sesija za ovu pretragu'}</h3><p class="muted u-mt-05">${st.only&&!st.mine.length?'Kliknite „Moj raspored“ pored sesije koju želite da pratite.':'Probajte drugu reč ili uklonite filter.'}</p><button type="button" class="cds--btn cds--btn--tertiary" id="reset">Prikaži sve</button></div>`;
html+=`<p class="helper u-mt-15">${searching?'Rezultati iz svih dana. ':''}Satnica je primer na osnovu programa za 2026.</p>`;
$('list').innerHTML=html;
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.day=+b.dataset.i;st.q='';$('q').value='';st.only=false;render()});
arrows($('tabs'),()=>st.day,v=>{st.day=v;render()},'tab');
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.ty=b.dataset.t;render()});
$('q').addEventListener('input',e=>{st.q=e.target.value;render()});
$('onlyMine').addEventListener('change',e=>{st.only=e.target.checked;render()});
$('mineBtn').addEventListener('click',()=>{st.only=!st.only;render()});
$('list').addEventListener('click',e=>{
if(e.target.closest('#reset')){st={...st,ty:'all',q:'',only:false};$('q').value='';render();return}
const b=e.target.closest('.add');if(!b)return;const id=b.dataset.id;
st.mine=st.mine.includes(id)?st.mine.filter(x=>x!==id):[...st.mine,id];save();render();document.dispatchEvent(new Event('mine'));
const nb=document.querySelector(`.add[data-id="${id}"]`);if(nb)nb.focus()});

/* prijava na novosti: u prototipu samo provera adrese i poruka, ništa se ne šalje */
$('nf').addEventListener('submit',e=>{e.preventDefault();const v=$('nfe').value.trim();$('nfok').textContent=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)?'Hvala! Javićemo vam čim otvorimo prijave.':'Upišite ispravnu e-mail adresu.'});
render();
/* deljeno stanje za raspored.js i shell.js */
window.K={
  get st(){return st},
  render,save,
  setMine(ids){st.mine=ids;save();render();document.dispatchEvent(new Event('mine'))},
  showDay(n){if(n>=0&&n<D.length){st.day=n;st.q='';$('q').value='';st.only=false;render()}},
  openAcc
};
/* ---------- pokret: ulazak sekcija i brojanje ---------- */
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!calm&&'IntersectionObserver' in window){
document.documentElement.classList.add('rv');
const seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}},{rootMargin:'0px 0px -8% 0px'});
for(const el of document.querySelectorAll('[data-rv]'))seen.observe(el);
setTimeout(()=>{for(const el of document.querySelectorAll('[data-rv]'))if(el.getBoundingClientRect().top<innerHeight)el.classList.add('in')},1200);
/* brojke na početnoj broje od 0 do data-n kad uđu u ekran */
const cnt=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){cnt.unobserve(e.target);const el=e.target,to=+el.dataset.n,t0=performance.now(),dur=1100;
const step=t=>{const p=Math.min(1,(t-t0)/dur);el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}},{threshold:.6});
for(const el of document.querySelectorAll('[data-n]'))cnt.observe(el);
}
}
