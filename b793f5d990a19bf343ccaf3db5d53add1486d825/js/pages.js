/* NOVE STRANICE: predavači, smeštaj i put, arhiva, sponzori, engleski.
   Svi podaci su primer dok ne stignu pravi; imena predavača ostaju [Predavač]. */
{
/* Podaci iz CMS-a (js/podaci.js, pravi alati/build.py); bez njega važe primer vrednosti ispod. */
const N=(window.KONGRES&&KONGRES.nizovi)||{};
const $=id=>document.getElementById(id);
const ico=(n,s=16)=>`<svg class="ico" width="${s}" height="${s}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const who=n=>/biti objavljen/.test(n)?'[Predavač]':/inostranstva/.test(n)?'[Predavač iz inostranstva]':n;

/* ---------- predavači ---------- */
const PL=[];D.forEach((day,di)=>day.s.forEach(s=>(s.k||[]).forEach(k=>PL.push({k,s,day,di}))));
function plist(){
  const mine=K.st.mine;
  $('plist').innerHTML=PL.map(({k,s,day},i)=>{const [n,...ins]=who(k[2]).split(',');const on=mine.includes(s.id);
  return `<article class="pl"><div class="pl__code">${k[0]}</div><div><p class="helper">${day.d}, ${day.dt} · ${s.f} · ${s.r}</p><h3 class="h3">${k[1]}</h3><p class="pl__who"><b>${n}</b>${ins.length?`, ${ins.join(',').trim()}`:''}</p>
  <details class="pl__more"><summary>Sažetak i biografija</summary><p>[Sažetak predavanja u 3 do 4 rečenice. Stiže uz konačni program.]</p><p>[Zvanje, ustanova i uža oblast rada predavača.]</p></details></div>
  <button type="button" class="cds--btn cds--btn--sm ${on?'cds--btn--primary':'cds--btn--tertiary'} pl__add" data-id="${s.id}" aria-pressed="${on}" aria-label="${on?'Ukloni iz mog rasporeda':'Dodaj u moj raspored'}: ${k[1]}">${on?'U rasporedu':'Moj raspored'}<svg class="ico cds--btn__icon" width="16" height="16" aria-hidden="true"><use href="#i-${on?'check':'add'}"/></svg></button></article>`}).join('');
}
$('plist').addEventListener('click',e=>{const b=e.target.closest('.pl__add');if(!b)return;const id=b.dataset.id,m=K.st.mine;K.setMine(m.includes(id)?m.filter(x=>x!==id):[...m,id]);const nb=$('plist').querySelector(`[data-id="${id}"]`);if(nb)nb.focus()});
document.addEventListener('mine',plist);plist();
$('mods').innerHTML=D.flatMap((day,di)=>day.s.filter(s=>!['br','op'].includes(s.ty)).map(s=>`<div class="row"><p class="row__k">${day.d.slice(0,3)} ${s.f}</p><div><h3 class="row__h">${s.h}</h3><p class="helper">${s.r}</p></div><p class="row__v">[Moderator] · [Moderator]</p></div>`)).join('');

/* ---------- smeštaj i put ---------- */
const HOT=N.HOT||[['Zepter','Sve kongresne sale, izložba i postavka postera','u hotelu','78 €'],['Fontana','Pored šetališta, bazen sa termalnom vodom','oko 400 m','72 €'],['Tonanti','Mirniji deo banje, spa centar','oko 700 m','70 €']];
$('hotels').innerHTML=HOT.map(h=>`<article class="cds--tile hotel"><p class="helper">4*, sa doručkom</p><h3 class="h3">Hotel ${h[0]}</h3><p>${h[1]}</p><dl class="hotel__dl"><dt>Do sala</dt><dd>${h[2]}</dd><dt>Noćenje po osobi, dvokrevetna</dt><dd>${h[3]}</dd></dl></article>`).join('');

/* shematska mapa: projekcija geografskih koordinata u viewBox 520×560 */
const P=(lat,lon)=>[Math.round((lon-19.45)*168),Math.round((45.45-lat)*232)];
const C={ns:['Novi Sad',45.27,19.83,'290 km'],bg:['Beograd',44.82,20.46,'200 km'],kg:['Kragujevac',44.01,20.91,'80 km'],ca:['Čačak',43.89,20.35,'60 km'],kv:['Kraljevo',43.72,20.69,'25 km'],ks:['Kruševac',43.58,21.33,'35 km'],ni:['Niš',43.32,21.90,'110 km']};
const VB=P(43.62,20.89);
const RD=[['ns','bg'],['bg','kg'],['kg','kv'],['bg','ca'],['ca','kv'],['kv','vb'],['ni','ks'],['ks','vb']];
const at=k=>k==='vb'?VB:P(C[k][1],C[k][2]);
const AIR=[['BEG',44.82,20.29,'Aerodrom Beograd'],['KVO',43.82,20.59,'Aerodrom Morava'],['INI',43.34,21.85,'Aerodrom Niš']];
$('mapSrb').insertAdjacentHTML('beforeend',
  RD.map(([a,b])=>{const p=at(a),q=at(b);return `<line class="m-road" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}).join('')+
  AIR.map(a=>{const p=P(a[1],a[2]);return `<g class="m-air"><rect x="${p[0]-9}" y="${p[1]-9}" width="18" height="18"/><use href="#t-plane" x="${p[0]-7}" y="${p[1]-7}" width="14" height="14"/><text x="${p[0]-14}" y="${p[1]+5}" text-anchor="end">${a[0]}</text></g>`}).join('')+
  Object.values(C).map(c=>{const p=P(c[1],c[2]),left=c[0]==='Čačak';return `<g class="m-city"><circle cx="${p[0]}" cy="${p[1]}" r="5"/><text x="${p[0]+(left?-10:10)}" y="${p[1]-6}" text-anchor="${left?'end':'start'}">${c[0]}<tspan x="${p[0]+(left?-10:10)}" dy="16" class="m-km">${c[3]}</tspan></text></g>`}).join('')+
  `<g class="m-vb"><circle cx="${VB[0]}" cy="${VB[1]}" r="16"/><circle cx="${VB[0]}" cy="${VB[1]}" r="7"/><text x="${VB[0]-24}" y="${VB[1]+42}" text-anchor="middle">Vrnjačka Banja</text></g>`);
$('mapVb').insertAdjacentHTML('beforeend',`
<path class="m-park" d="M150 190 C220 160 330 170 380 220 L360 330 C300 360 210 350 160 310Z"/>
<path class="m-river" d="M40 300 C140 280 220 240 300 260 S440 330 500 300"/>
<path class="m-street" d="M20 380 L500 380 M120 60 L190 540 M300 40 L330 540 M60 160 L480 140"/>
<text class="m-lbl m-lbl--soft" x="250" y="300" text-anchor="middle">Park i šetalište</text>
<text class="m-lbl m-lbl--soft" x="470" y="290" text-anchor="end">Vrnjačka reka</text>
${[['Zepter, sale',255,410,1],['Fontana',360,200,0],['Tonanti',110,110,0]].map(h=>`<g class="m-hotel${h[3]?' is-main':''}"><circle cx="${h[1]}" cy="${h[2]}" r="${h[3]?14:10}"/><text x="${h[3]?h[1]-22:h[1]+20}" y="${h[2]+6}"${h[3]?' text-anchor="end"':''}>${h[0]}</text></g>`).join('')}
<g class="m-stop"><rect x="452" y="372" width="16" height="16"/><text x="505" y="412" text-anchor="end">Autobuska stanica</text></g>
<g class="m-stop"><rect x="292" y="32" width="16" height="16"/><text x="318" y="46">Železnička stanica</text></g>
<g class="m-walk"><line x1="255" y1="410" x2="360" y2="200"/><text x="330" y="330">oko 5 min</text></g>`);
const RT=N.RT||[['car','Automobilom','Iz Beograda oko 2 h 30 min, autoputem do Kraljeva ili Kruševca. Učesnici sa ID karticom parkiraju besplatno kod hotela Zepter.'],
['bus','Autobusom','Redovne linije iz Beograda, Niša, Kraljeva i Kruševca. Autobuska stanica je u centru, oko 10 minuta hoda do hotela Zepter.'],
['train','Vozom','Stanica Vrnjačka Banja na pruzi Kraljevo–Stalać. Od stanice do hotela taksijem oko 5 minuta.'],
['plane','Avionom','Aerodrom Morava kod Kraljeva oko 35 km, Niš oko 120 km, Beograd oko 200 km. Za predavače organizujemo prevoz sa aerodroma.'],
['bus','Prevoz za članove ORS-a','Organizovan iz Beograda, Novog Sada, Niša i Kragujevca, u sklopu ORS paketa. Polasci se objavljuju mesec dana pred kongres.']];
$('routes').innerHTML=RT.map(r=>`<div class="route"><svg width="32" height="32" aria-hidden="true"><use href="#t-${r[0]}"/></svg><div><h3 class="h3">${r[1]}</h3><p>${r[2]}</p></div></div>`).join('');

/* ---------- arhiva ---------- */
const YR=N.YR||[['2026','Vrnjačka Banja, hotel Zepter','Reumatoidni artritis, spondiloartritisi, miopatije i vaskulitisi','https://kongres2026.ures.org.rs/'],['2025','[Mesto]','[Teme kongresa]'],['2024','[Mesto]','[Teme kongresa]'],['2023','[Mesto]','[Teme kongresa]']];
$('years').innerHTML=YR.map(y=>`<div class="row"><p class="row__k figure-sm">${y[0]}</p><div><h3 class="row__h">${y[1]}</h3><p class="helper">${y[2]}</p></div><p class="row__v">${y[3]?`<a class="go go--ext" href="${y[3]}" target="_blank" rel="noopener">Sajt kongresa${ico('ext')}<span class="cds--visually-hidden"> (novi prozor)</span></a>`:'<span class="helper">Program i zbornik [PDF]</span>'}</p></div>`).join('');
const ZB=PL.map(({k})=>['2026',k[0],k[1],who(k[2]).split(',')[0]]);
const zr=()=>{const q=$('zq').value.trim().toLowerCase();const r=ZB.filter(z=>!q||z.join(' ').toLowerCase().includes(q));
  $('zbList').innerHTML=r.length?r.map(z=>`<div class="row"><p class="row__k">${z[0]} · ${z[1]}</p><div><h3 class="row__h">${z[2]}</h3><p class="helper">${z[3]}</p></div><p class="row__v"><span class="helper">Sažetak</span></p></div>`).join(''):'<p class="muted">Nema rezultata. Probajte drugu reč.</p>'};
$('zq').addEventListener('input',zr);zr();
const AW=N.AW||[['Najbolja usmena prezentacija'],['Najbolji poster'],['Najbolji prikaz slučaja','„Izazovi iz prakse“'],['Doprinos između dva kongresa','do 40 godina'],['Doprinos između dva kongresa','preko 40 godina'],['Plaketa za životno delo']];
$('awards').innerHTML=AW.map(a=>`<article class="cds--tile award"><p class="helper">2026${a[1]?` · ${a[1]}`:''}</p><h3 class="h3">${a[0]}</h3><p class="muted">[Dobitnik], [ustanova]</p></article>`).join('');

/* ---------- sponzori ---------- */
const AB=N.AB||[['Reumatolozi',46],['Specijalizanti i mladi lekari',17],['Pacijenti i članovi ORS-a',13],['Interna i opšta praksa',13],['Medicinske sestre i fizioterapeuti',11]];
$('audBars').innerHTML=AB.map(b=>`<div class="bar"><span class="bar__l">${b[0]}</span><span class="bar__t"><i data-w="${b[1]*2}"></i></span><b class="bar__v">${b[1]}%</b></div>`).join('');
/* širina trake se postavlja preko CSSOM-a (CSP ne dozvoljava style="" u HTML-u) */
for(const i of $('audBars').querySelectorAll('[data-w]'))i.style.width=i.dataset.w+'%';
const PK=N.PK||[['Cena','9.000 €','6.000 €','3.500 €'],['Satelitski simpozijum','40 min','20 min','–'],['Izložbeni prostor','20 m²','16 m²','12 m²'],['Izbor pozicije štanda','prvi','drugi','treći'],['Oglas u Zborniku','korice i cela strana','cela strana','pola strane'],['Logo','sajt, bina, torba','sajt, bina','sajt'],['Uključene kotizacije','6','4','2']];
$('pkTable').innerHTML=`<thead><tr><th scope="col"><div class="cds--table-header-label">Stavka</div></th>${['Zlatni','Srebrni','Bronzani'].map(n=>`<th scope="col"><div class="cds--table-header-label">${n}</div></th>`).join('')}</tr></thead><tbody>${PK.map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
/* plan hola: [oznaka, x, y, š, v, m², status, rang] */
const BO=[['A1',40,40,120,80,20,'res','Zlatni'],['A2',170,40,120,80,20,'opt','Zlatni'],['A3',430,40,120,80,20,'free','Zlatni'],['A4',560,40,120,80,20,'free','Zlatni'],
['B1',40,150,90,70,16,'res','Srebrni'],['B2',40,230,90,70,16,'free','Srebrni'],['B3',590,150,90,70,16,'free','Srebrni'],['B4',590,230,90,70,16,'opt','Srebrni'],
['C1',160,310,70,60,12,'free','Bronzani'],['C2',240,310,70,60,12,'res','Bronzani'],['C3',410,310,70,60,12,'free','Bronzani'],['C4',490,310,70,60,12,'free','Bronzani'],
['D1',40,320,50,50,4,'free','Štand'],['D2',630,320,50,50,4,'res','Štand']];
/* status štanda iz CMS-a (Pokrovitelji i sponzori › Štandovi); položaj na planu ostaje u kodu */
if(N.BO_STATUS)for(const b of BO)if(N.BO_STATUS[b[0]])b[6]=N.BO_STATUS[b[0]];
const STN={free:'slobodno',opt:'opcija, čeka potvrdu',res:'rezervisano'};
$('floorSvg').insertAdjacentHTML('beforeend',`<rect class="fl-hall" x="20" y="20" width="680" height="380"/>
<rect class="fl-zone" x="300" y="40" width="120" height="80"/><text class="fl-t" x="360" y="86" text-anchor="middle">Ulaz u salu</text>
<rect class="fl-zone" x="200" y="150" width="320" height="120"/><text class="fl-t" x="360" y="205" text-anchor="middle">Kafe pauze</text><text class="fl-t fl-t--s" x="360" y="226" text-anchor="middle">i poster panoi</text>
<text class="fl-t" x="360" y="392" text-anchor="middle">Glavni ulaz, registracija</text>
${BO.map(b=>`<g class="booth booth--${b[6]}" tabindex="0" role="button" data-b="${b[0]}" aria-label="Štand ${b[0]}, ${b[5]} m², ${STN[b[6]]}"><rect x="${b[1]}" y="${b[2]}" width="${b[3]}" height="${b[4]}"/><text x="${b[1]+b[3]/2}" y="${b[2]+b[4]/2+5}" text-anchor="middle">${b[0]}</text></g>`).join('')}`);
const PR={20:'u zlatnom paketu',16:'u srebrnom paketu',12:'u bronzanom paketu',4:'1.200 €'};
function booth(id){const b=BO.find(x=>x[0]===id);if(!b)return;
  for(const g of $('floorSvg').querySelectorAll('.booth'))g.classList.toggle('is-sel',g.dataset.b===id);
  $('boothInfo').innerHTML=`<h3 class="bill__h">Štand ${b[0]}</h3><dl class="hotel__dl"><dt>Veličina</dt><dd>${b[5]} m²</dd><dt>Namenjen</dt><dd>${b[7]==='Štand'?'pojedinačni zakup':b[7]+' paket'}</dd><dt>Cena</dt><dd>${PR[b[5]]}</dd><dt>Status</dt><dd><span class="cds--tag cds--tag--${b[6]==='free'?'green':b[6]==='opt'?'warm-gray':'red'} u-m-0"><span class="cds--tag__label">${STN[b[6]]}</span></span></dd></dl>${b[6]==='free'?`<a class="cds--btn cds--btn--primary u-mt-1" href="#sp-kontakt" data-booth="${b[0]}">Zatraži štand ${b[0]}</a>`:''}`}
$('floorSvg').addEventListener('click',e=>{const g=e.target.closest('.booth');if(g)booth(g.dataset.b)});
$('floorSvg').addEventListener('keydown',e=>{const g=e.target.closest('.booth');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();booth(g.dataset.b)}});
$('boothInfo').addEventListener('click',e=>{const a=e.target.closest('[data-booth]');if(a){$('spP').value='Samo štand'}});
const IT=N.IT||[['Štand 4 m², bez paketa','1.200 €'],['Termin za satelitski simpozijum, 20 min','2.500 €'],['Logo na kongresnoj torbi','1.500 €'],['Trake za ID kartice','1.000 €'],['Oglas u Zborniku, cela strana','600 €'],['Brendirana kafe pauza','800 €']];
$('items').innerHTML=IT.map(i=>`<div class="row"><div><h3 class="row__h">${i[0]}</h3></div><p class="row__v figure-sm">${i[1]}</p></div>`).join('')+'<p class="helper u-mt-075">Cene su primer, bez PDV-a.</p>';
$('spForm').addEventListener('submit',e=>{e.preventDefault();const ok=$('spF').value.trim()&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($('spM').value.trim());$('spOk').textContent=ok?`Hvala. Ponuda za „${$('spP').value}“ stiže u roku od dva radna dana.`:'Upišite naziv kompanije i ispravnu e-mail adresu.'});

/* ---------- engleski ---------- */
const EN=N.EN||[['Wednesday','13 October','Opening and rheumatoid arthritis','From 15:00'],['Thursday','14 October','Spondyloarthritis','09:00 to 19:00'],['Friday','15 October','Myopathies and vasculitis, joint session with patients','09:00 to 17:00'],['Saturday','16 October','Challenges from practice, awards and closing','09:00 to 14:00']];
$('enDays').innerHTML=EN.map(d=>`<div class="row"><p class="row__k">${d[0]}<br><span class="helper">${d[1]}</span></p><div><h3 class="row__h">${d[2]}</h3></div><p class="row__v helper">${d[3]}</p></div>`).join('');
}
