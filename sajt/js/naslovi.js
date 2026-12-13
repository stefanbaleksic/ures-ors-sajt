/* NASLOVI U POKRETU (stilovi u css/naslovi.css)
   Deli naslove u heru i naslove sekcija na reči, ne dirajući <em> i <br>.
   Hero naslov kreće kad se stranica otkrije (shell.js zove Naslovi.play u prelazu),
   naslovi sekcija kad njihova sekcija dobije .in pri skrolu. Uz prefers-reduced-motion ništa. */
{
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const done=new WeakSet();
function split(h){
  if(done.has(h))return;done.add(h);
  let i=0;
  const wrap=(node)=>{
    for(const n of [...node.childNodes]){
      if(n.nodeType===3){
        const f=document.createDocumentFragment();
        for(const p of n.textContent.split(/(\s+)/)){
          if(!p)continue;
          if(/^\s+$/.test(p)){f.appendChild(document.createTextNode(p));continue}
          const w=document.createElement('span');w.className='w';
          const s=document.createElement('span');s.className='w__i';s.textContent=p;s.style.setProperty('--w',i++);
          w.appendChild(s);f.appendChild(w);
        }
        n.replaceWith(f);
      }else if(n.nodeType===1&&n.tagName!=='BR')wrap(n);
    }
  };
  wrap(h);h.style.setProperty('--n',i);
}
const heads=()=>document.querySelectorAll('.hero h1,.sec-head :is(h2,.h2),[data-rv] > h2.h2,[data-rv] > div > h2.h2');
/* klasa .is-in na naslovu prati .in njegove sekcije */
const mark=h=>{const r=h.closest('[data-rv]');if(!r)return;
  const sync=()=>h.classList.toggle('is-in',r.classList.contains('in'));sync();
  new MutationObserver(sync).observe(r,{attributes:true,attributeFilter:['class']})};
function play(v){
  const hero=v&&v.querySelector('.hero');if(!hero)return;
  const h=hero.querySelector('h1');if(!h)return;split(h);
  h.classList.remove('is-in');hero.classList.remove('is-in');void h.offsetWidth;
  requestAnimationFrame(()=>{h.classList.add('is-in');hero.classList.add('is-in')});
}
window.Naslovi={play:calm?()=>{}:play};
if(!calm){
  document.documentElement.classList.add('nsl');
  for(const h of document.querySelectorAll('.hero h1'))split(h);
  let first=true;
  document.addEventListener('view',()=>{for(const h of document.querySelectorAll('.hero h1')){h.style.transform='';h.style.opacity=''}
    if(!first)return;first=false;play(document.querySelector('.view:not([hidden])'))});
  /* naslovi sekcija: posle shell.js, koji podstranicama dodeljuje data-rv */
  document.addEventListener('DOMContentLoaded',()=>{
    for(const h of heads()){if(h.closest('.hero'))continue;split(h);mark(h)}
  });
  /* pri skrolu hero naslov blago odlazi naviše i bledi, u ritmu gradijenta */
  let t=0;
  addEventListener('scroll',()=>{if(t)return;t=requestAnimationFrame(()=>{t=0;
    const h=document.querySelector('.view:not([hidden]) .hero h1');if(!h)return;
    const hh=h.closest('.hero').offsetHeight,y=Math.min(scrollY,hh);
    h.style.transform=y?`translateY(${(y*.18).toFixed(1)}px)`:'';h.style.opacity=y?(1-y/hh*.7).toFixed(3):''})},{passive:true});
}
}
