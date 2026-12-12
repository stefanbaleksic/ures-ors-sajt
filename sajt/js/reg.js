/* REGISTRACIJA I SAŽECI: tok u koracima, obračun sa PDV-om, status.
   Prototip: ništa se ne šalje, prijava i sažetak ostaju u localStorage ovog pregledača. */
{
/* Podaci iz CMS-a (js/podaci.js, pravi alati/build.py); bez njega važe primer vrednosti ispod. */
const N=(window.KONGRES&&KONGRES.nizovi)||{};
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=n=>n.toLocaleString('sr-Latn-RS',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+' €';
const RATE=N.RATE||117.15; /* primer srednjeg kursa NBS */
const day=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const end=s=>new Date(day(s).getTime()+864e5-1);
const now=new Date();
const left=d=>Math.ceil((end(d)-now)/864e5);
const store={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};

/* ---------- rokovi sa statusom ---------- */
const DL=N.DL||[['Otvaranje prijava','2027-03-01',null],['Rana registracija','2027-03-01','2027-07-01'],['Prijava sažetaka','2027-03-01','2027-08-25'],['Blok soba u hotelima','2027-03-01','2027-09-01'],['Odluka o sažecima',null,'2027-09-15'],['Redovna registracija','2027-07-02','2027-10-01'],['Kongres','2027-10-13','2027-10-16']];
const fmt=s=>day(s).toLocaleDateString('sr-Latn-RS',{day:'numeric',month:'long'});
$('deadlines').innerHTML=`<ul class="dl">${DL.map(([n,a,b])=>{
  let st,cls;
  const from=a||b,to=b||a;
  if(now<day(from)){st='Uskoro';cls='gray'}
  else if(now<=end(to)){st=a&&b?`Otvoreno, još ${left(to)} dana`:'Danas';cls='green'}
  else{st='Završeno';cls='cool-gray'}
  const when=a&&b?`${fmt(a)} – ${fmt(b)}`:fmt(a||b);
  return `<li><span class="dl__n">${n}</span><span class="dl__d">${when}</span><span class="cds--tag cds--tag--${cls}"><span class="cds--tag__label">${st}</span></span></li>`}).join('')}</ul>`;

/* ---------- Carbon progress indikator, završeni koraci su klikabilni ---------- */
function prog(el,steps,cur,go){
  el.innerHTML=steps.map((s,i)=>{const c=i<cur?'complete':i===cur?'current':'incomplete';const ic=i<cur?'done':i===cur?'now':'todo';
  return `<li class="cds--progress-step cds--progress-step--${c}"${i===cur?' aria-current="step"':''}><button type="button" class="cds--progress-step-button${i<cur?'':' cds--progress-step-button--unclickable'}" data-i="${i}"${i<cur?'':' tabindex="-1" aria-disabled="true"'}><svg class="ico" width="16" height="16" aria-hidden="true"><use href="#i-${ic}"/></svg><div class="cds--progress-text"><p class="cds--progress-label">${s}</p><p class="cds--progress-optional">Korak ${i+1} od ${steps.length}${i<cur?', završen':''}</p></div><span class="cds--progress-line"></span></button></li>`}).join('');
  el.onclick=e=>{const b=e.target.closest('button[data-i]');if(b&&+b.dataset.i<cur)go(+b.dataset.i)};
}

/* ---------- provera polja: Carbon invalid stanje + poruka ispod polja ---------- */
function err(input,msg){
  const wrap=input.closest('.f')||input.parentElement;
  let p=wrap.querySelector('.field-err[data-for="'+input.id+'"]');
  if(!msg){input.classList.remove('cds--text-input--invalid');input.removeAttribute('aria-invalid');if(p)p.remove();return true}
  if(!p){p=document.createElement('p');p.className='field-err';p.dataset.for=input.id;p.id=input.id+'E';wrap.appendChild(p);
    input.setAttribute('aria-describedby',((input.getAttribute('aria-describedby')||'')+' '+p.id).trim())}
  p.textContent=msg;input.classList.add('cds--text-input--invalid');input.setAttribute('aria-invalid','true');return false;
}
const mailOk=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
function check(list){let first=null;for(const [el,msg] of list){if(!err(el,msg)&&!first)first=el}if(first)first.focus();return !first}

/* ================= REGISTRACIJA ================= */
const CAT=N.CAT||[
 {id:'spec',n:'Specijalista',d:'Lekari specijalisti i subspecijalisti',p:[220,250,280],lic:1},
 {id:'spz',n:'Specijalizant, sestra ili fizioterapeut',d:'Uz potvrdu ustanove',p:[140,170,200],lic:1,proof:1},
 {id:'stud',n:'Student medicine',d:'Uz indeks, najviše 60 mesta',p:[50,70,null],proof:1,dinner:35},
 {id:'pak',n:'Kongresni paket',d:'Kotizacija za specijaliste i 3 noći u hotelu',p:[450,480,null],stay:230,single:240,lic:1},
 {id:'ors',n:'ORS kotizacija',d:'Članovi Udruženja obolelih, dva dana programa',p:[50,50,60]},
 {id:'orsp',n:'ORS paket',d:'ORS kotizacija, 2 noći i organizovan prevoz',p:[120,120,null],stay:70,single:50,trans:1}];
const RANA=N.RANA_DO||'2027-07-01',POCETAK=(window.KONGRES&&KONGRES.kongres.datum_od)||'2027-10-13';
const per=now<=end(RANA)?0:now<day(POCETAK)?1:2;
const PER=N.PER||['Važi rana cena, za uplatu do 1. jula 2027.','Važi redovna cena, do 1. oktobra 2027.','Cena na licu mesta.'];
$('regPeriod').textContent=PER[per]+' Cene su po osobi.';
const R={step:0,cat:'spec',hotel:'Zepter',room:'2',din:false,tr:false};
const price=c=>c.p[per]??c.p[1];
$('catList').innerHTML=CAT.map(c=>`<label class="choice__i"><input type="radio" name="cat" value="${c.id}"${c.id===R.cat?' checked':''}><span class="choice__b"><span class="choice__t"><b>${c.n}</b><span class="helper">${c.d}</span></span><span class="choice__p figure-sm">${eur(price(c))}</span></span></label>`).join('');
$('catList').addEventListener('change',e=>{R.cat=e.target.value;sync()});
const cat=()=>CAT.find(c=>c.id===R.cat);

function stayBox(){
  const c=cat();
  if(!c.stay){$('stayBox').innerHTML=`<div class="cds--inline-notification cds--inline-notification--info cds--inline-notification--low-contrast u-max-none" role="status"><div class="cds--inline-notification__details"><svg class="ico cds--inline-notification__icon" width="20" height="20" aria-hidden="true"><use href="#i-info"/></svg><div class="cds--inline-notification__text-wrapper"><div class="cds--inline-notification__title">Kotizacija ne uključuje smeštaj</div><div class="cds--inline-notification__subtitle">Sobu možete da rezervišete sami po kongresnoj ceni, ili da izaberete paket.</div></div></div></div>${c.id==='spec'?'<button type="button" class="cds--btn cds--btn--tertiary cds--btn--sm u-mt-1" id="toPak">Prebaci na kongresni paket, 3 noći</button>':''}`;return}
  $('stayBox').innerHTML=`<fieldset class="sub"><legend class="cds--label">Hotel</legend><div class="cds--radio-button-group">${['Zepter','Fontana','Tonanti'].map(h=>`<div class="cds--radio-button-wrapper"><input class="cds--radio-button" type="radio" name="hotel" id="h${h}" value="${h}"${R.hotel===h?' checked':''}><label class="cds--radio-button__label" for="h${h}"><span class="cds--radio-button__appearance"></span><span class="cds--radio-button__label-text">${h}</span></label></div>`).join('')}</div></fieldset>
  <fieldset class="sub"><legend class="cds--label">Soba</legend><div class="cds--radio-button-group"><div class="cds--radio-button-wrapper"><input class="cds--radio-button" type="radio" name="room" id="rm2" value="2"${R.room==='2'?' checked':''}><label class="cds--radio-button__label" for="rm2"><span class="cds--radio-button__appearance"></span><span class="cds--radio-button__label-text">Dvokrevetna, uključeno</span></label></div><div class="cds--radio-button-wrapper"><input class="cds--radio-button" type="radio" name="room" id="rm1" value="1"${R.room==='1'?' checked':''}><label class="cds--radio-button__label" for="rm1"><span class="cds--radio-button__appearance"></span><span class="cds--radio-button__label-text">Jednokrevetna, doplata ${eur(c.single)}</span></label></div></div></fieldset>`;
}
$('stayBox').addEventListener('change',e=>{if(e.target.name==='hotel')R.hotel=e.target.value;if(e.target.name==='room')R.room=e.target.value;bill()});
$('stayBox').addEventListener('click',e=>{if(e.target.closest('#toPak')){R.cat='pak';$('catList').querySelector('[value="pak"]').checked=true;sync();$('stayBox').querySelector('input')?.focus()}});
$('rDin').addEventListener('change',e=>{R.din=e.target.checked;bill()});
$('rTr').addEventListener('change',e=>{R.tr=e.target.checked;bill()});
for(const r of document.querySelectorAll('[name=racun]'))r.addEventListener('change',()=>{$('firmFields').hidden=!$('rcU').checked});

function lines(){
  const c=cat(),L=[],p=price(c);
  if(c.stay){L.push([c.id==='pak'?'Kotizacija, specijalista':'ORS kotizacija',p-c.stay,0]);L.push([`Smeštaj, hotel ${R.hotel}`,c.stay,10]);if(R.room==='1')L.push(['Doplata za jednokrevetnu sobu',c.single,10])}
  else L.push([`Kotizacija, ${c.n.toLowerCase()}`,p,0]);
  if(c.dinner){if(R.din)L.push(['Zajednička večera',c.dinner,20])}
  if(c.trans)L.push(['Prevoz, uključen u paket',0,20]);else if(R.tr)L.push(['Prevoz iz Beograda i nazad',30,20]);
  return L;
}
const vatOf=(a,r)=>r?a*r/(100+r):0;
function bill(){
  const L=lines();const tot=L.reduce((s,l)=>s+l[1],0);const vat=L.reduce((s,l)=>s+vatOf(l[1],l[2]),0);
  $('billRows').innerHTML=L.map(l=>`<tr><td>${l[0]}</td><td>${l[2]?`${l[2]}%, uklj.`:'ne iskazuje se'}</td><td class="num">${eur(l[1])}</td></tr>`).join('');
  $('billTot').textContent=eur(tot);
  $('billRsd').textContent=`≈ ${Math.round(tot*RATE).toLocaleString('sr-Latn-RS')} RSD`;
  $('billNote').textContent=(vat?`U iznos je uključen PDV od ${eur(Math.round(vat*100)/100)}. `:'')+`Kotizacija je bez PDV-a, po članu 35, stav 7 Zakona o PDV-u. Dinarski iznos po primeru kursa ${RATE.toString().replace('.',',')} RSD za 1 €.`;
  return {L,tot,vat};
}
function sync(){
  const c=cat();
  $('licWrap').hidden=!c.lic;$('proofWrap').hidden=!c.proof;
  $('rDin').checked=c.dinner?R.din:true;$('rDin').disabled=!c.dinner;
  $('rDinL').textContent=c.dinner?`Zajednička večera, petak 20:30, doplata ${eur(c.dinner)}`:'Zajednička večera, petak 20:30, uključena';
  $('rTr').checked=c.trans?true:R.tr;$('rTr').disabled=!!c.trans;
  $('rTr').nextElementSibling.querySelector('span').textContent=c.trans?'Prevoz, uključen u ORS paket':'Prevoz iz Beograda i nazad, 30 €';
  stayBox();bill();
}
const RS=['Kategorija','Podaci','Smeštaj i dodaci','Pregled'];
function regGo(i){
  R.step=i;
  for(const f of $('regForm').querySelectorAll('.wiz__step'))f.hidden=+f.dataset.step!==i;
  prog($('regProg'),RS,i,regGo);
  $('regBack').hidden=i===0;
  $('regNext').firstChild.textContent=i===3?'Pošalji prijavu':'Dalje';
  $('regErr').textContent='';
  if(i===3)review();
}
function review(){
  const b=bill(),c=cat();
  const rows=[['Kategorija',c.n],['Ime i prezime',$('rIme').value],['E-mail',$('rMail').value],['Ustanova',`${$('rUst').value}, ${$('rGrad').value}`],['Račun glasi na',$('rcU').checked?`${$('rFirm').value}, PIB ${$('rPib').value}`:'mene lično'],['Smeštaj',c.stay?`hotel ${R.hotel}, ${R.room==='1'?'jednokrevetna':'dvokrevetna'} soba`:'nije uključen'],['Za uplatu',`${eur(b.tot)}, ≈ ${Math.round(b.tot*RATE).toLocaleString('sr-Latn-RS')} RSD`]];
  $('regReview').innerHTML=rows.map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
}
function regValid(){
  const c=cat();
  if(R.step!==1)return true;
  const l=[[$('rIme'),$('rIme').value.trim().length<3?'Upišite ime i prezime.':''],[$('rMail'),mailOk($('rMail').value.trim())?'':'Upišite ispravnu e-mail adresu, na primer ime@bolnica.rs.'],[$('rUst'),$('rUst').value.trim()?'':'Upišite ustanovu u kojoj radite ili studirate.'],[$('rGrad'),$('rGrad').value.trim()?'':'Upišite grad.']];
  if($('rcU').checked){l.push([$('rFirm'),$('rFirm').value.trim()?'':'Upišite naziv za račun.']);l.push([$('rPib'),/^\d{9}$/.test($('rPib').value.trim())?'':'PIB ima tačno 9 cifara.'])}
  else{err($('rFirm'),'');err($('rPib'),'')}
  if(c.proof)l.push([$('rProof'),$('rProof').files.length?'':'Priložite potvrdu ustanove ili indeks.']);else err($('rProof'),'');
  return check(l);
}
$('regBack').addEventListener('click',()=>{regGo(R.step-1);$('regProg').querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})});
$('regForm').addEventListener('submit',e=>{
  e.preventDefault();
  if(!regValid()){$('regErr').textContent='Proverite označena polja.';return}
  if(R.step<3){regGo(R.step+1);$('regForm').querySelector('.wiz__step:not([hidden]) legend').scrollIntoView({block:'center'});$('regForm').querySelector('.wiz__step:not([hidden]) input:not([disabled])')?.focus({preventScroll:true});return}
  if(!$('rOk').checked){$('rOkE').hidden=false;$('rOk').focus();return}
  $('rOkE').hidden=true;
  const b=bill();
  const reg={ref:'UR27-'+String(Math.floor(1000+Math.random()*8999)),when:new Date().toLocaleDateString('sr-Latn-RS'),cat:cat().n,ime:$('rIme').value.trim(),mail:$('rMail').value.trim(),tot:b.tot,vat:b.vat,st:1};
  store.set('ures27reg',reg);status();
  $('reg-status').scrollIntoView();$('regStatus').querySelector('h3')?.focus();
});
/* „Registruj se“ u kotizaciji bira kategoriju */
document.addEventListener('click',e=>{const a=e.target.closest('a[data-cat]');if(!a)return;R.cat=a.dataset.cat;const r=$('catList').querySelector(`[value="${R.cat}"]`);if(r)r.checked=true;regGo(0);sync()});

const SS=['Prijava primljena','Predračun poslat','Uplata evidentirana','Potvrda i ID kartica'];
const SD=['Sačuvali smo prijavu.','Predračun sa brojem računa i pozivom na broj je na vašem e-mailu.','Uplata je stigla. Potvrda kreće u roku od dva radna dana.','Registracija je potvrđena. ID karticu preuzimate na pultu u holu hotela Zepter.'];
function status(){
  const r=store.get('ures27reg');
  if(!r){$('regStatus').innerHTML='<p class="muted">Još nema prijave iz ovog pregledača. Kad pošaljete prijavu, ovde vidite svaki korak, od predračuna do potvrde.</p>';return}
  $('regStatus').innerHTML=`<div class="status"><div><p class="helper">Broj prijave</p><h3 class="h3" tabindex="-1">${esc(r.ref)}</h3><p class="muted">${esc(r.ime)} · ${esc(r.cat)} · ${eur(r.tot)}</p><p class="helper">Poslato ${esc(r.when)} Potvrde idu na ${esc(r.mail)}.</p></div>
  <ul class="cds--progress cds--progress--vertical status__prog">${SS.map((s,i)=>{const c=i<r.st?'complete':i===r.st?'current':'incomplete';return `<li class="cds--progress-step cds--progress-step--${c}"${i===r.st?' aria-current="step"':''}><div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg class="ico" width="16" height="16" aria-hidden="true"><use href="#i-${i<r.st?'done':i===r.st?'now':'todo'}"/></svg><div class="cds--progress-text"><p class="cds--progress-label">${s}</p><p class="cds--progress-optional">${i<=r.st?SD[i]:'Sledi'}</p></div><span class="cds--progress-line"></span></div></li>`}).join('')}</ul>
  <div class="btn-row">${r.st<3?'<button type="button" class="cds--btn cds--btn--tertiary cds--btn--sm" id="stNext">Prikaži sledeći korak (demo)</button>':''}<button type="button" class="cds--btn cds--btn--ghost cds--btn--sm" id="stNew">Nova prijava</button></div></div>`;
}
$('regStatus').addEventListener('click',e=>{const r=store.get('ures27reg');if(!r)return;
  if(e.target.closest('#stNext')){r.st++;store.set('ures27reg',r);status()}
  if(e.target.closest('#stNew')){store.del('ures27reg');status();regGo(0);$('reg-forma').scrollIntoView()}});
regGo(0);sync();status();

/* ================= SAŽETAK ================= */
const A={step:0};
$('aTema').innerHTML=TOPICS.map(t=>`<option>${t}</option>`).join('');
const PARTS={std:[['uvod','Uvod i cilj'],['metod','Metode'],['rez','Rezultati'],['zak','Zaključak']],cas:[['uvod','Uvod'],['slucaj','Prikaz slučaja'],['zak','Zaključak']]};
const vrsta=()=>document.querySelector('[name=vrsta]:checked').value;
const kind=()=>vrsta()==='Prikaz slučaja'?'cas':'std';
const txt={};
function parts(){
  $('absParts').innerHTML=PARTS[kind()].map(([k,l])=>`<div class="f"><label class="cds--label" for="ap-${k}">${l}</label><textarea class="cds--text-area" id="ap-${k}" data-k="${k}" rows="3">${esc(txt[k]||'')}</textarea></div>`).join('')+'<div class="f"><label class="cds--label" for="ap-kw">Ključne reči, do 5, odvojene zarezom</label><input class="cds--text-input" id="ap-kw" value="'+esc(txt.kw||'')+'"></div>';
  wc();
}
const words=()=>PARTS[kind()].reduce((n,[k])=>n+((txt[k]||'').trim().match(/\S+/g)||[]).length,0);
function wc(){const n=words();$('wc').textContent=`${n} od 300 reči`;$('wc').classList.toggle('is-over',n>300)}
$('absParts').addEventListener('input',e=>{const t=e.target;if(t.dataset.k){txt[t.dataset.k]=t.value;wc()}else if(t.id==='ap-kw')txt.kw=t.value});
for(const r of document.querySelectorAll('[name=vrsta]'))r.addEventListener('change',parts);
/* koautori */
let co=[];
function coR(){$('coList').innerHTML=co.map((c,i)=>`<li class="coauth__i"><div class="f"><label class="cds--label" for="co${i}n">Koautor ${i+1}, ime i prezime</label><input class="cds--text-input" id="co${i}n" data-i="${i}" data-f="n" value="${esc(c.n)}"></div><div class="f"><label class="cds--label" for="co${i}u">Ustanova</label><input class="cds--text-input" id="co${i}u" data-i="${i}" data-f="u" value="${esc(c.u)}"></div><button type="button" class="cds--btn cds--btn--ghost cds--btn--icon-only cds--btn--md" data-rm="${i}" aria-label="Ukloni koautora ${i+1}"><svg class="ico" width="16" height="16" aria-hidden="true"><use href="#i-close"/></svg></button></li>`).join('');$('coAdd').hidden=co.length>=8}
$('coAdd').addEventListener('click',()=>{co.push({n:'',u:''});coR();$('co'+(co.length-1)+'n').focus()});
$('coList').addEventListener('input',e=>{const t=e.target;if(t.dataset.i)co[+t.dataset.i][t.dataset.f]=t.value});
$('coList').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;co.splice(+b.dataset.rm,1);coR();$('coAdd').focus()});

const AS=['Autori','Sažetak','Pregled i slanje'];
function absGo(i){
  A.step=i;
  for(const f of $('absForm').querySelectorAll('.wiz__step'))f.hidden=+f.dataset.step!==i;
  prog($('absProg'),AS,i,absGo);
  $('absBack').hidden=i===0;
  $('absNext').firstChild.textContent=i===2?'Pošalji sažetak':'Dalje';
  $('absErr').textContent='';
  if(i===2)preview();
}
function preview(){
  const au=[{n:$('aIme').value.trim(),u:$('aUst').value.trim()},...co.filter(c=>c.n.trim())];
  const us=[...new Set(au.map(a=>a.u||'[ustanova]'))];
  $('absPrev').innerHTML=`<p class="helper">${esc(vrsta())} · ${esc($('aTema').value)}</p><h3 class="h3">${esc($('aNaslov').value)}</h3><p class="abs-preview__au">${au.map((a,i)=>`${i===0?'<u>':''}${esc(a.n)}${i===0?'</u>':''}<sup>${us.indexOf(a.u||'[ustanova]')+1}</sup>`).join(', ')}</p><p class="helper">${us.map((u,i)=>`<sup>${i+1}</sup>${esc(u)}`).join('; ')}</p>${PARTS[kind()].map(([k,l])=>`<p><b>${l}.</b> ${esc(txt[k]||'')}</p>`).join('')}${txt.kw?`<p class="helper"><b>Ključne reči:</b> ${esc(txt.kw)}</p>`:''}`;
}
function absValid(){
  if(A.step===0){const l=[[$('aIme'),$('aIme').value.trim().length<3?'Upišite ime i prezime autora koji izlaže.':''],[$('aMail'),mailOk($('aMail').value.trim())?'':'Upišite ispravnu e-mail adresu.'],[$('aUst'),$('aUst').value.trim()?'':'Upišite ustanovu i grad.']];
    co.forEach((c,i)=>l.push([$('co'+i+'n'),c.n.trim()||!c.u.trim()?'':'Upišite ime koautora ili uklonite red.']));return check(l)}
  if(A.step===1){const l=[[$('aNaslov'),$('aNaslov').value.trim().length<10?'Naslov ima bar 10 znakova.':'']];
    for(const [k,lab] of PARTS[kind()])l.push([$('ap-'+k),(txt[k]||'').trim()?'':`Popunite deo „${lab}“.`]);
    const kw=(txt.kw||'').split(',').filter(x=>x.trim()).length;l.push([$('ap-kw'),kw>5?'Najviše 5 ključnih reči.':'']);
    if(!check(l))return false;
    if(words()>300){$('absErr').textContent=`Sažetak ima ${words()} reči. Skratite ga na 300.`;$('ap-'+PARTS[kind()][0][0]).focus();return false}
  }
  return true;
}
$('absBack').addEventListener('click',()=>absGo(A.step-1));
$('absForm').addEventListener('submit',e=>{
  e.preventDefault();
  if(!absValid()){if(!$('absErr').textContent)$('absErr').textContent='Proverite označena polja.';return}
  if(A.step<2){absGo(A.step+1);$('absForm').querySelector('.wiz__step:not([hidden]) legend').scrollIntoView({block:'center'});return}
  if(!$('aOk').checked){$('aOkE').hidden=false;$('aOk').focus();return}
  $('aOkE').hidden=true;
  store.set('ures27abs',{id:'S-'+String(Math.floor(100+Math.random()*899)),title:$('aNaslov').value.trim(),vrsta:vrsta(),when:new Date().toLocaleDateString('sr-Latn-RS'),st:0});
  absSt();$('absErr').textContent='Sažetak je poslat. Status pratite desno.';$('absStatus').querySelector('h4')?.focus();
});
const XS=['Poslat','Na recenziji','Odluka naučnog odbora','Termin u programu'];
const XD=['Potvrda je na e-mailu. Sažetak možete da menjate do 25. avgusta.','Dva recenzenta ocenjuju rad, bez imena autora.','Odluka stiže do 15. septembra 2027.','Datum, sala i vreme izlaganja su u programu i u vašem rasporedu.'];
function absSt(){
  const a=store.get('ures27abs');
  $('absLeft').textContent=now<day('2027-03-01')?'Prijava se otvara 1. marta 2027. Formular možete da probate već sada.':now<=end('2027-08-25')?`Do roka je ostalo ${left('2027-08-25')} dana.`:'Rok za sažetke je prošao.';
  if(!a){$('absStatus').innerHTML='<p class="helper">Kad pošaljete sažetak, ovde pratite recenziju i odluku.</p><ul class="mini"><li>Najviše 300 reči</li><li>Bez tabela, slika i referenci</li><li>Jedan autor izlaže najviše dva rada</li></ul>';return}
  $('absStatus').innerHTML=`<p class="helper">${esc(a.id)} · ${esc(a.vrsta)}</p><h4 class="abs-t" tabindex="-1">${esc(a.title)}</h4><ul class="cds--progress cds--progress--vertical">${XS.map((s,i)=>{const c=i<a.st?'complete':i===a.st?'current':'incomplete';return `<li class="cds--progress-step cds--progress-step--${c}"><div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg class="ico" width="16" height="16" aria-hidden="true"><use href="#i-${i<a.st?'done':i===a.st?'now':'todo'}"/></svg><div class="cds--progress-text"><p class="cds--progress-label">${s}</p><p class="cds--progress-optional">${i<=a.st?XD[i]:'Sledi'}</p></div><span class="cds--progress-line"></span></div></li>`}).join('')}</ul><div class="btn-row">${a.st<3?'<button type="button" class="cds--btn cds--btn--tertiary cds--btn--sm" id="aNext">Sledeći korak (demo)</button>':''}<button type="button" class="cds--btn cds--btn--ghost cds--btn--sm" id="aNew">Novi sažetak</button></div>`;
}
$('absStatus').addEventListener('click',e=>{const a=store.get('ures27abs');if(!a)return;
  if(e.target.closest('#aNext')){a.st++;store.set('ures27abs',a);absSt()}
  if(e.target.closest('#aNew')){store.del('ures27abs');absSt();absGo(0)}});
parts();coR();absGo(0);absSt();
}
