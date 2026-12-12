/* MOJ RASPORED: kalendar (.ics), deljenje linkom (#moj-s2-s6), rad bez interneta (PWA). */
{
const $=id=>document.getElementById(id);
const byId={};D.forEach((day,di)=>day.s.forEach(s=>byId[s.id]={s,day,di}));
const sorted=ids=>ids.filter(id=>byId[id]).sort((a,b)=>byId[a].di-byId[b].di||byId[a].s.f.localeCompare(byId[b].s.f));
const framed=window.self!==window.top||!!window.claude;

function list(){
  const ids=sorted(K.st.mine);
  $('shareUrl').value=ids.length?location.href.split('#')[0]+'#moj-'+ids.join('-'):'';
  $('icsBtn').disabled=$('shareBtn').disabled=!ids.length;
  if(!ids.length){$('mineList').innerHTML='<div class="empty empty--flat"><h3 class="h3">Raspored je prazan</h3><p class="muted u-mt-05">U satnici kliknite „Moj raspored“ pored sesija koje želite da pratite.</p><a class="cds--btn cds--btn--tertiary" href="#satnica">Na satnicu</a></div>';return}
  let html='',last=-1;
  for(const id of ids){const {s,day,di}=byId[id];
    if(di!==last){html+=`<p class="kicker mine__day">${day.d}, ${day.dt}</p>`;last=di}
    html+=`<div class="mine__row"><span class="mine__t">${s.f}–${s.t}</span><div><b>${s.h}</b><span class="helper">${s.r}</span></div><button type="button" class="cds--btn cds--btn--ghost cds--btn--icon-only cds--btn--md" data-rm="${id}" aria-label="Ukloni iz rasporeda: ${s.h}"><svg class="ico" width="16" height="16" aria-hidden="true"><use href="#i-close"/></svg></button></div>`}
  $('mineList').innerHTML=html+`<p class="helper u-mt-1">${ids.length} ${ids.length===1?'sesija':ids.length<5?'sesije':'sesija'}. Čuva se u ovom pregledaču, i bez interneta.</p>`;
}
$('mineList').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;K.setMine(K.st.mine.filter(x=>x!==b.dataset.rm));$('icsBtn').focus()});
document.addEventListener('mine',list);

/* ---------- .ics: lokalno vreme kongresa je CEST (UTC+2) ---------- */
const z=n=>String(n).padStart(2,'0');
/* prvi dan iz CMS-a (js/podaci.js); -2 h = letnje vreme u Beogradu (CEST), važi za kongres pre poslednje nedelje oktobra */
const D0=((window.KONGRES&&KONGRES.kongres.datum_od)||'2027-10-13').split('-').map(Number);
const utc=(di,hm)=>{const [h,m]=hm.split(':').map(Number);const d=new Date(Date.UTC(D0[0],D0[1]-1,D0[2]+di,h-2,m));return `${d.getUTCFullYear()}${z(d.getUTCMonth()+1)}${z(d.getUTCDate())}T${z(d.getUTCHours())}${z(d.getUTCMinutes())}00Z`};
const icsEsc=t=>String(t).replace(/<[^>]+>/g,'').replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');
function ics(ids){
  const st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const ev=sorted(ids).map(id=>{const {s,di}=byId[id];const desc=[s.x,...(s.k||[]).map(k=>`${k[0]} ${k[1]}`)].filter(Boolean).join('\n');
    return ['BEGIN:VEVENT',`UID:${id}-2027@kongres.ures.org.rs`,`DTSTAMP:${st}`,`DTSTART:${utc(di,s.f)}`,`DTEND:${utc(di,s.t)}`,`SUMMARY:${icsEsc(s.h)}`,`LOCATION:${icsEsc((s.r||'')+', hotel Zepter, Vrnjačka Banja')}`,desc?`DESCRIPTION:${icsEsc(desc)}`:'','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Za 15 minuta','TRIGGER:-PT15M','END:VALARM','END:VEVENT'].filter(Boolean).join('\r\n')});
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//UReS ORS//Kongres 2027//SR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:UReS/ORS 2027',...ev,'END:VCALENDAR'].join('\r\n')+'\r\n';
}
let dl=null;
if(window.claude&&claude.use)claude.use('downloads').then(d=>{dl=d}).catch(()=>{});
const say=(id,t)=>{$(id).textContent=t};
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}
$('icsBtn').addEventListener('click',async()=>{
  const ids=K.st.mine;if(!ids.length)return;const data=ics(ids),name='ures-ors-2027-moj-raspored.ics';
  if(dl){try{await dl.save({filename:name,data});say('icsMsg','Fajl je sačuvan. Otvorite ga i kalendar će ponuditi da doda sesije.')}catch(e){say('icsMsg',e&&e.code==='declined'?'Preuzimanje je otkazano.':'Preuzimanje nije uspelo. Probajte ponovo.')}return}
  if(!framed){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar'}));a.download=name;document.body.appendChild(a);a.click();a.remove();say('icsMsg','Fajl je preuzet.');return}
  say('icsMsg',await copy(data)?'U ovom pregledu preuzimanje nije dozvoljeno, pa smo sadržaj .ics fajla kopirali. Na sajtu kongresa dugme preuzima fajl.':'Preuzimanje u ovom pregledu nije dozvoljeno. Na sajtu kongresa dugme preuzima fajl.');
});
$('shareBtn').addEventListener('click',async()=>{const u=$('shareUrl').value;if(!u)return;
  if(await copy(u))say('shareMsg','Link je kopiran. Pošaljite ga porukom ili e-mailom.');
  else{$('shareUrl').select();say('shareMsg','Označili smo link. Kopirajte ga sa Ctrl+C ili dugim pritiskom.')}});

/* ---------- raspored koji je neko poslao ---------- */
let incoming=[];
window.RS={shared(ids){
  incoming=sorted(ids);if(!incoming.length)return;
  const fresh=incoming.filter(id=>!K.st.mine.includes(id));
  $('sharedT').textContent=`Raspored koji vam je poslat, ${incoming.length} ${incoming.length===1?'sesija':incoming.length<5?'sesije':'sesija'}`;
  $('sharedS').textContent=incoming.map(id=>`${byId[id].day.d.slice(0,3)} ${byId[id].s.f} ${byId[id].s.h}`).join(' · ');
  $('sharedAdd').hidden=!fresh.length;$('shared').hidden=false;
}};
$('sharedAdd').addEventListener('click',()=>{K.setMine([...new Set([...K.st.mine,...incoming])]);$('shared').hidden=true;$('raspored').scrollIntoView();$('icsBtn').focus()});
$('sharedNo').addEventListener('click',()=>{$('shared').hidden=true;$('mineBtn').focus()});

/* ---------- rad bez interneta ---------- */
const off=t=>say('offMsg',t);
if(framed)off('U ovom pregledu pregledač ne dozvoljava rad bez interneta. Na sajtu kongresa program i raspored se čuvaju na telefonu posle prve posete.');
else if('serviceWorker' in navigator)navigator.serviceWorker.register(document.documentElement.dataset.start?'/sw.js':'sw.js').then(()=>off('Spremno: program i vaš raspored rade i bez interneta.')).catch(()=>off('Ovaj pregledač ne može da sačuva sajt za rad bez interneta. Raspored ostaje sačuvan.'));
else off('Ovaj pregledač ne podržava rad bez interneta. Raspored ostaje sačuvan.');
addEventListener('offline',()=>off('Nema interneta. Prikazujemo sačuvan program i vaš raspored.'));
list();
}
