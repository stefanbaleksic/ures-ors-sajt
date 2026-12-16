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
$('hotels').innerHTML=HOT.map(h=>`<article class="cds--tile hotel"><figure class="hotel__img"><img src="/img/hoteli/${h[0].toLowerCase()}.jpg" alt="Hotel ${h[0]}, Vrnjačka Banja" width="900" height="600" loading="lazy" decoding="async"></figure><div class="hotel__b"><p class="helper">4*, sa doručkom</p><h3 class="h3">Hotel ${h[0]}</h3><p>${h[1]}</p><dl class="hotel__dl"><dt>Do sala</dt><dd>${h[2]}</dd><dt>Noćenje po osobi, dvokrevetna</dt><dd>${h[3]}</dd></dl></div></article>`).join('');

/* mapa Srbije: obris iz Natural Earth (world-atlas, javno vlasništvo), projekcija u viewBox 520×640 */
const P=(lat,lon)=>[+(lon*96.39-1756.4).toFixed(1),+(6217.45-lat*134).toFixed(1)];
const SRB='M177.7 516.3L179.1 512.7L178.7 508.6L181.5 502.0L174.9 494.6L173.9 489.8L178.7 485.7L189.1 490.0L191.6 487.1L192.2 481.9L196.8 479.9L204.7 478.5L205.8 473.3L205.4 470.1L204.0 467.9L192.9 461.1L182.5 458.6L173.5 449.1L167.6 445.0L164.5 440.3L162.4 440.3L159.3 443.4L152.7 443.4L148.5 440.9L143.7 433.3L140.9 434.4L138.8 434.2L132.6 431.9L124.6 423.3L120.8 416.1L114.9 410.2L111.0 404.1L96.1 396.8L93.7 394.6L92.0 390.9L92.0 387.1L93.7 384.2L96.1 384.2L99.2 376.7L100.3 376.2L104.1 376.7L108.3 374.0L111.7 376.9L114.5 383.0L116.6 378.9L122.2 379.9L120.8 374.6L121.5 371.3L123.9 368.8L123.9 365.1L119.4 353.4L109.7 342.5L101.7 330.3L97.2 327.1L98.6 325.1L97.9 322.4L99.2 320.3L102.7 319.7L110.4 325.1L126.0 324.4L128.4 323.7L132.2 320.8L134.6 316.7L132.9 313.1L130.8 314.5L125.3 310.2L121.5 305.2L120.1 300.9L117.6 302.2L110.0 295.9L109.3 291.4L104.8 284.8L99.2 285.3L90.2 282.1L85.4 272.8L86.1 267.4L88.8 263.8L87.5 252.0L90.9 250.9L92.3 249.3L93.4 244.3L99.6 235.0L101.7 229.6L105.8 225.5L110.0 207.0L111.4 205.9L111.4 204.5L109.0 200.9L106.9 201.1L104.8 199.3L102.4 199.7L98.2 198.8L94.4 199.7L93.0 197.3L83.3 203.6L76.7 205.4L74.6 201.6L74.3 198.8L76.7 197.5L78.1 197.7L80.2 200.0L81.6 200.2L85.0 195.7L87.8 193.6L86.4 190.7L84.3 191.4L83.3 190.5L84.3 184.6L82.9 176.0L81.9 173.0L79.5 170.3L79.5 169.0L80.9 167.8L88.1 167.8L88.8 165.8L86.8 161.3L89.9 161.3L93.0 164.9L96.8 165.8L101.0 165.1L102.7 163.3L104.5 165.1L112.8 164.7L114.2 163.3L114.5 160.1L113.5 157.4L111.4 156.8L110.0 154.3L90.6 149.3L87.1 147.5L84.7 144.5L84.0 140.5L77.0 139.6L73.9 136.6L72.9 134.6L77.7 132.3L78.8 131.0L75.3 126.4L74.6 123.9L76.0 120.5L82.6 121.7L85.4 119.0L84.3 116.9L79.8 115.3L76.7 111.5L71.1 115.1L69.4 115.3L65.6 110.6L66.6 104.5L71.5 99.1L71.5 95.9L67.0 92.7L65.2 85.0L60.0 78.2L61.1 72.6L65.2 72.1L65.9 71.2L65.9 70.1L62.8 67.6L65.9 64.7L65.6 62.6L73.9 63.8L72.9 60.6L75.7 58.5L79.8 58.3L79.8 54.5L81.2 51.8L83.6 50.9L85.7 51.8L87.1 54.5L89.2 55.6L97.9 56.5L100.3 55.8L103.8 50.4L111.4 49.0L114.2 45.4L118.7 43.2L120.8 40.2L123.2 38.9L122.2 35.5L128.1 31.4L139.5 30.3L151.3 36.1L164.5 31.6L170.7 32.1L174.9 34.3L180.1 32.8L182.5 33.0L184.6 35.2L187.7 33.9L194.7 38.9L200.9 46.3L205.4 56.5L212.7 60.6L217.9 65.1L223.1 66.2L226.6 68.5L229.7 74.2L232.8 76.7L233.5 81.9L237.7 88.0L238.7 88.9L241.5 88.9L244.0 85.0L246.4 85.2L247.1 86.6L246.7 97.5L244.3 106.3L244.6 108.6L247.4 113.3L248.5 118.3L244.6 121.5L245.3 123.3L250.2 125.5L254.7 131.4L261.0 136.8L266.2 142.9L274.1 146.3L276.6 148.8L277.6 149.1L281.4 146.8L285.9 152.7L290.8 156.8L306.8 160.6L312.0 164.2L315.4 168.1L315.4 171.5L312.0 173.0L310.6 175.1L310.6 177.6L308.5 183.2L306.4 184.6L303.6 184.8L301.6 187.7L301.9 188.9L304.7 189.3L305.0 191.6L307.1 193.0L312.0 193.9L317.5 196.3L320.0 199.7L319.6 202.2L314.4 204.5L306.1 204.7L303.3 205.6L300.9 209.9L304.3 212.0L306.1 215.6L315.8 217.2L323.4 217.2L325.2 218.7L327.6 225.8L331.1 229.4L335.9 230.7L340.8 230.7L350.1 227.8L360.6 232.8L363.7 233.2L364.7 234.1L368.5 245.2L371.7 247.7L372.7 251.6L376.5 254.0L380.7 253.8L382.1 252.5L393.2 232.8L393.5 230.7L400.8 227.6L405.3 223.0L410.9 224.4L417.5 231.9L420.9 234.4L424.1 235.9L431.7 236.9L437.9 243.4L435.9 247.5L431.7 248.8L424.1 245.2L420.2 245.7L418.8 247.0L417.1 252.9L410.9 254.5L410.2 259.3L412.9 263.1L412.9 267.4L414.7 271.2L420.2 277.4L430.0 280.5L431.0 290.9L425.8 293.6L422.7 298.2L423.0 300.0L421.6 305.4L422.7 310.8L421.3 312.9L415.7 313.8L412.6 318.8L403.9 320.6L402.9 322.4L402.2 330.1L400.8 333.0L398.0 347.3L399.1 350.9L401.5 353.8L401.5 358.1L403.2 363.3L408.1 367.4L409.8 370.1L410.9 377.6L410.2 380.5L414.3 391.8L418.8 394.8L421.6 398.0L425.8 398.4L428.2 402.3L434.1 403.6L443.1 413.1L443.8 417.6L449.4 424.7L452.5 426.9L458.8 428.7L459.1 432.1L456.3 440.9L454.2 443.9L451.1 446.1L449.4 450.4L444.2 456.3L439.0 458.1L435.5 469.2L434.1 470.6L428.6 472.6L421.3 470.6L418.5 471.0L416.1 473.1L412.9 472.8L405.3 480.3L407.7 487.1L410.9 490.7L406.7 498.2L407.4 500.0L405.3 512.7L413.6 519.9L416.1 525.3L413.3 535.3L409.5 536.9L405.0 545.7L399.4 546.4L397.3 547.5L393.9 546.6L390.7 543.7L390.0 539.8L386.6 542.8L369.9 549.1L363.7 547.5L357.4 544.6L352.9 548.0L346.7 548.6L335.9 555.2L333.1 557.9L322.0 556.3L317.9 557.5L315.8 557.5L314.4 556.3L313.0 557.9L309.9 556.3L308.2 557.2L309.2 560.4L305.0 559.3L301.9 560.4L296.4 569.5L296.7 577.2L295.7 577.4L290.8 576.5L283.5 567.0L280.0 564.0L277.3 563.1L270.7 569.2L247.1 578.5L244.3 583.7L242.9 590.3L244.0 601.4L241.2 607.3L237.0 610.4L233.5 606.3L231.1 609.5L228.3 608.8L226.3 606.3L225.6 602.7L228.3 598.9L229.0 594.8L228.3 590.3L224.5 579.6L224.5 572.9L219.7 561.1L215.5 555.9L203.7 546.8L194.3 546.6L192.6 543.4L192.6 539.6L190.2 536.7L191.2 533.3L188.8 530.1L186.0 523.3L184.6 521.3Z';
/* [naziv, širina, dužina, km, strana natpisa (l/r), pomak y] */
const C={ns:['Novi Sad',45.27,19.83,'290 km','r',0],bg:['Beograd',44.82,20.46,'200 km','r',0],kg:['Kragujevac',44.01,20.91,'80 km','r',-8],ca:['Čačak',43.89,20.35,'60 km','l',-10],kv:['Kraljevo',43.72,20.69,'25 km','l',22],ks:['Kruševac',43.58,21.33,'35 km','r',-4],ni:['Niš',43.32,21.90,'110 km','r',4]};
const VB=P(43.62,20.89);
/* putevi kao niz tačaka (auto-put A1, A2, Moravski koridor), zaobljeni Catmull-Rom krivom */
const RD=[[[45.27,19.83],[45.02,20.1],[44.82,20.46]],
[[44.82,20.46],[44.5,20.78],[44.15,21.08],[43.73,21.42],[43.32,21.9]],
[[44.82,20.46],[44.4,20.2],[44.1,20.3],[43.89,20.35],[43.72,20.69]],
[[44.15,21.08],[44.01,20.91],[43.86,20.78],[43.72,20.69]],
[[43.58,21.33],[43.66,21.4],[43.73,21.42]]];
const KOR=[[43.72,20.69],[43.62,20.89],[43.58,21.33]];
const crv=ll=>{const p=ll.map(q=>P(q[0],q[1]));let d=`M${p[0]}`;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=`C${(b[0]+(c[0]-a[0])/6).toFixed(1)} ${(b[1]+(c[1]-a[1])/6).toFixed(1)} ${(c[0]-(e[0]-b[0])/6).toFixed(1)} ${(c[1]-(e[1]-b[1])/6).toFixed(1)} ${c[0]} ${c[1]}`}return d};
const AIR=[['BEG',44.82,20.29,-1],['KVO',43.82,20.59,-1],['INI',43.2,21.86,0]];
$('mapSrb').insertAdjacentHTML('beforeend',
  `<defs><pattern id="mDots" width="14" height="14" patternUnits="userSpaceOnUse"><circle class="m-dot" cx="7" cy="7" r=".9"/></pattern><clipPath id="mClip"><path d="${SRB}"/></clipPath></defs>
<path class="m-land" d="${SRB}"/><rect class="m-tex" width="520" height="640" clip-path="url(#mClip)"/><path class="m-border" d="${SRB}"/>
<g clip-path="url(#mClip)"><circle class="m-ring" cx="${VB[0]}" cy="${VB[1]}" r="67"/><circle class="m-ring" cx="${VB[0]}" cy="${VB[1]}" r="134"/></g>`+
  RD.map((r,i)=>`<path class="m-road" pathLength="1" data-d="${i}" d="${crv(r)}"/>`).join('')+`<path class="m-road m-road--kor" pathLength="1" d="${crv(KOR)}"/>`+
  AIR.map(a=>{const p=P(a[1],a[2]);return `<g class="m-air"><rect x="${p[0]-8}" y="${p[1]-8}" width="16" height="16" rx="1"/><use href="#t-plane" x="${p[0]-6}" y="${p[1]-6}" width="12" height="12"/><text x="${a[3]?p[0]-13:p[0]}" y="${a[3]?p[1]+4:p[1]+22}" text-anchor="${a[3]?'end':'middle'}">${a[0]}</text></g>`}).join('')+
  Object.values(C).map((c,i)=>{const p=P(c[1],c[2]),l=c[4]==='l',x=p[0]+(l?-10:10),y=p[1]+c[5];return `<g class="m-city" data-d="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="4"/><text x="${x}" y="${y}" text-anchor="${l?'end':'start'}">${c[0]}<tspan x="${x}" dy="14" class="m-km">${c[3]}</tspan></text></g>`}).join('')+
  `<g class="m-vb"><circle class="m-vb__pulse" cx="${VB[0]}" cy="${VB[1]}" r="9"/><circle class="m-vb__halo" cx="${VB[0]}" cy="${VB[1]}" r="15"/><circle class="m-vb__dot" cx="${VB[0]}" cy="${VB[1]}" r="6.5"/><path class="m-vb__lead" d="M${VB[0]} ${VB[1]+8}V${VB[1]+44}"/><text x="${VB[0]}" y="${VB[1]+66}" text-anchor="middle">Vrnjačka Banja</text></g>
<g class="m-scale"><path d="M40 600h120m-120-4v8m120-8v8"/><text x="100" y="590" text-anchor="middle">100 km</text></g>`);
$('mapVb').insertAdjacentHTML('beforeend',`
<defs><pattern id="mTrees" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><circle class="m-tree" cx="6" cy="6" r="2.4"/><circle class="m-tree" cx="17" cy="15" r="1.8"/></pattern>
<clipPath id="mFrame"><rect width="520" height="640"/></clipPath></defs>
<g clip-path="url(#mFrame)">
<rect class="m-ground" width="520" height="640"/>
<path class="m-park" d="M120 232C200 190 330 196 410 250L392 392C320 424 212 414 138 368Z"/><path class="m-parktex" d="M120 232C200 190 330 196 410 250L392 392C320 424 212 414 138 368Z"/>
<g class="m-street"><path d="M-10 452H530M96 -10 176 650M318 -10 344 650M-10 150 530 128"/><path class="m-street--s" d="M420 128 452 452M-10 300 110 300M200 452 214 650M344 560 530 548"/></g>
<path class="m-river" id="mRiver" d="M-10 356C110 330 200 282 292 304S446 384 530 350"/>
<path class="m-prom" d="M-10 342C108 316 198 268 290 290S446 370 530 336"/>
<text class="m-lbl m-lbl--water"><textPath href="#mRiver" startOffset="99%" text-anchor="end"><tspan dy="-9">Vrnjačka reka</tspan></textPath></text>
<text class="m-lbl m-lbl--soft" x="232" y="258" text-anchor="middle">Park i šetalište</text>
<path class="m-walk" pathLength="1" d="M262 474C268 420 300 330 372 232"/><path class="m-walk" pathLength="1" d="M262 474C200 400 150 250 118 138"/>
<g class="m-time"><rect x="296" y="284" width="76" height="22" rx="11"/><text x="334" y="299" text-anchor="middle">oko 5 min</text></g>
<g class="m-time"><rect x="118" y="276" width="76" height="22" rx="11"/><text x="156" y="291" text-anchor="middle">oko 9 min</text></g>
${[['Fontana',372,232,0],['Tonanti',118,138,0],['Zepter',262,474,1]].map(h=>`<g class="m-hotel${h[3]?' is-main':''}"><path d="M${h[1]} ${h[2]}c-5-9-13-15-13-24a13 13 0 0 1 26 0c0 9-8 15-13 24z"/><circle cx="${h[1]}" cy="${h[2]-24}" r="4.5"/><text x="${h[1]+20}" y="${h[2]-19}">${h[3]?'Hotel Zepter':h[0]}</text>${h[3]?`<text class="m-sub" x="${h[1]+20}" y="${h[2]-3}">kongresne sale</text>`:''}</g>`).join('')}
<g class="m-stop"><rect x="440" y="440" width="24" height="24" rx="1"/><use href="#t-bus" x="444" y="444" width="16" height="16"/><text x="452" y="482" text-anchor="middle">Autobuska stanica</text></g>
<g class="m-stop"><rect x="306" y="34" width="24" height="24" rx="1"/><use href="#t-train" x="310" y="38" width="16" height="16"/><text x="340" y="51">Železnička stanica</text></g>
<g class="m-north"><circle cx="476" cy="590" r="17"/><path d="M476 578l6 17-6-4-6 4z"/><text x="476" y="566" text-anchor="middle">S</text></g>
</g>`);
for(const e of document.querySelectorAll('.maps [data-d]'))e.style.setProperty('--d',e.dataset.d);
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
[...$('audBars').children].forEach((b,i)=>b.style.setProperty('--i',i));
const PK=N.PK||[['Cena','9.000 €','6.000 €','3.500 €'],['Satelitski simpozijum','40 min','20 min','–'],['Izložbeni prostor','20 m²','16 m²','12 m²'],['Izbor pozicije štanda','prvi','drugi','treći'],['Oglas u Zborniku','korice i cela strana','cela strana','pola strane'],['Logo','sajt, bina, torba','sajt, bina','sajt'],['Uključene kotizacije','6','4','2']];
const PKN=[['Zlatni','gold'],['Srebrni','silver'],['Bronzani','bronze']];
$('pkTable').innerHTML=`<thead><tr><th scope="col"><span class="pk__cap">Šta dobijate</span></th>${PKN.map((n,i)=>`<th scope="col" class="pk__h pk__h--${n[1]}"><span class="pk__rank">${n[0]} sponzor</span><span class="pk__price">${PK[0][i+1]}</span></th>`).join('')}</tr></thead><tbody>${PK.slice(1).map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c=>c==='–'?'<td class="pk__no"><span aria-hidden="true">–</span><span class="cds--visually-hidden">nije uključeno</span></td>':`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
/* plan hola: [oznaka, x, y, š, v, m², status, rang] */
const BO=[['A1',40,40,120,80,20,'res','Zlatni'],['A2',170,40,120,80,20,'opt','Zlatni'],['A3',430,40,120,80,20,'free','Zlatni'],['A4',560,40,120,80,20,'free','Zlatni'],
['B1',40,150,90,70,16,'res','Srebrni'],['B2',40,230,90,70,16,'free','Srebrni'],['B3',590,150,90,70,16,'free','Srebrni'],['B4',590,230,90,70,16,'opt','Srebrni'],
['C1',160,310,70,60,12,'free','Bronzani'],['C2',240,310,70,60,12,'res','Bronzani'],['C3',410,310,70,60,12,'free','Bronzani'],['C4',490,310,70,60,12,'free','Bronzani'],
['D1',40,320,50,50,4,'free','Štand'],['D2',630,320,50,50,4,'res','Štand']];
/* status štanda iz CMS-a (Pokrovitelji i sponzori › Štandovi); položaj na planu ostaje u kodu */
if(N.BO_STATUS)for(const b of BO)if(N.BO_STATUS[b[0]])b[6]=N.BO_STATUS[b[0]];
const STN={free:'slobodno',opt:'opcija, čeka potvrdu',res:'rezervisano'};
$('floorSvg').insertAdjacentHTML('beforeend',`<defs><pattern id="flHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="fl-hatch-bg" width="7" height="7"/><line class="fl-hatch" x1="0" y1="0" x2="0" y2="7"/></pattern>
<pattern id="flGrid" width="20" height="20" patternUnits="userSpaceOnUse"><circle class="fl-dot" cx="10" cy="10" r=".8"/></pattern></defs>
<rect class="fl-floor" x="20" y="20" width="680" height="380"/><rect class="fl-grid" x="20" y="20" width="680" height="380"/>
<path class="fl-wall" d="M310 20H20V400H290M430 400H700V20H410"/>
<path class="fl-door" d="M310 20v-8M410 20v-8M290 400v8M430 400v8"/>
<text class="fl-t fl-t--cap" x="360" y="34" text-anchor="middle">KONGRESNA SALA</text><path class="fl-arrow" d="M360 62V44m-5 6 5-6 5 6"/>
<text class="fl-t fl-t--s" x="360" y="80" text-anchor="middle">Ulaz u salu</text>
<rect class="fl-zone" x="200" y="150" width="320" height="120" rx="2"/>
<g class="fl-furn"><circle cx="232" cy="182" r="9"/><circle cx="232" cy="238" r="9"/><circle cx="488" cy="182" r="9"/><circle cx="488" cy="238" r="9"/><path d="M262 166h56M262 254h56M402 166h56M402 254h56"/></g>
<text class="fl-t" x="360" y="208" text-anchor="middle">Kafe pauze</text><text class="fl-t fl-t--s" x="360" y="228" text-anchor="middle">i poster panoi</text>
<path class="fl-arrow" d="M360 392v-18m-5 6 5-6 5 6"/><text class="fl-t fl-t--cap" x="360" y="416" text-anchor="middle">GLAVNI ULAZ · REGISTRACIJA</text>
${BO.map(b=>`<g class="booth booth--${b[6]}" tabindex="0" role="button" data-b="${b[0]}" aria-label="Štand ${b[0]}, ${b[5]} m², ${STN[b[6]]}"><rect x="${b[1]+2}" y="${b[2]+2}" width="${b[3]-4}" height="${b[4]-4}"/><text class="booth__n" x="${b[1]+12}" y="${b[2]+26}">${b[0]}</text>${b[4]>50?`<text class="booth__m" x="${b[1]+12}" y="${b[2]+b[4]-12}">${b[5]} m²</text>`:''}</g>`).join('')}`);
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
