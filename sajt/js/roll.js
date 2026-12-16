/* ROLL: tekst dugmadi i linkova se pri prelasku mišem „odmota“ slovo po slovo.
   Sopstveni kod, bez biblioteke. Svako slovo je span sa kopijom u ::after (data-c), reči se ne lome.
   Čitači ekrana: ime elementa ide kroz aria-label (ceo tekst, jednom), slova nisu posebni elementi za čitanje.
   Ne radi se uz prefers-reduced-motion ni na uređajima bez miša. */
{
const ok=matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
if(ok){
  const SEL='a.cds--btn,button.cds--btn,a.go,#nav a,#secnavList a,#lang,#hdrCta,.footer__map a,.footer__legal-list a,.footer__up';
  const SKIP='#regNext,#absNext,[data-noroll]';
  const STEP=14,MAX=26;
  function words(text,st){
    const f=document.createElement('span');f.className='roll__t';
    for(const part of text.split(/(\s+)/)){
      if(!part)continue;
      if(/^\s+$/.test(part)){f.append(' ');continue}
      const w=document.createElement('span');w.className='roll__w';
      for(const ch of part){const c=document.createElement('span');c.className='roll__c';c.dataset.c=ch;c.textContent=ch;c.style.setProperty('--ri',Math.min(st.i++,MAX)*STEP+'ms');w.append(c)}
      f.append(w);
    }
    return f;
  }
  const rawText=el=>{const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>!n.nodeValue.trim()||n.parentElement.closest('.roll__c,.cds--visually-hidden,svg')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});const r=[];while(tw.nextNode())r.push(tw.currentNode);return r};
  function wrap(el){
    let raw=rawText(el);
    const old=el.querySelectorAll('.roll__t');
    /* ako je neko zamenio tekst (jezik, stanje dugmeta), stari omotač se raspakuje pa se pravi nov */
    if(old.length){
      if(!raw.length&&![...old].some(w=>!w.querySelector('.roll__c')||[...w.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())))return;
      for(const w of old)w.replaceWith(w.textContent);
      el.normalize();raw=rawText(el);
    }
    if(!raw.length)return;
    const label=el.textContent.replace(/\s+/g,' ').trim();
    const st={i:0};
    for(const n of raw)n.replaceWith(words(n.nodeValue,st));
    el.classList.add('roll');
    if(!el.hasAttribute('aria-label')||el.dataset.rollLabel!==undefined){el.setAttribute('aria-label',label);el.dataset.rollLabel=''}
  }
  let t=0,busy=false;
  const mo=new MutationObserver(()=>{if(!busy&&!t)t=requestAnimationFrame(scan)});
  function scan(){
    t=0;busy=true;
    for(const el of document.querySelectorAll(SEL))if(!el.matches(SKIP))wrap(el);
    mo.takeRecords();busy=false;
  }
  scan();
  mo.observe(document.body,{childList:true,subtree:true,characterData:true});
  window.Roll={scan};
}
}
