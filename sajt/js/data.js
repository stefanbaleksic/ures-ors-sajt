/* PODACI: program, publika, pitanja, novosti. Primer podaci dok ne stignu pravi.
   Na pravom sajtu ovaj fajl pravi build Pages CMS-a iz sadrzaj/*.json; imena konstanti
   (TY, TAG, D, TOPICS, AUD, NEWS, FAQ) se ne menjaju, jer ih koriste app.js, pages.js, reg.js.
   BEZBEDNOST: tekstovi odavde idu u innerHTML (FAQ i NEWS smeju da imaju <p>, <a>, <span>).
   Pišu ih samo urednici kroz CMS; korisnički unos nikad ne ide ovde, nego kroz esc() u reg.js. */
/* vrste sesija: ključ → naziv filtera i boja Carbon oznake (TAG) */
const TY={plen:'Plenarna predavanja',usm:'Usmena saopštenja',pos:'Poster prezentacije',ors:'Program ORS-a',zaj:'Zajednička sesija',op:'Opšte'};
const TAG={plen:'blue',usm:'teal',pos:'purple',ors:'magenta',zaj:'cyan',op:'gray'};
/* D: dani programa. d dan, dt datum, th tema dana, s sesije:
   id (stalan, koristi se u Mom rasporedu i linku #moj-…), f/t od–do, ty vrsta (TY; br = pauza),
   r sala, h naslov, x opis, k predavanja [šifra, naslov, „zvanje ime, ustanova, grad“] */
const D=[
{d:'Sreda',dt:'13. oktobar',th:'Otvaranje i reumatoidni artritis',s:[
{id:'s1',f:'15:00',t:'15:30',ty:'op',r:'Velika sala',h:'Otvaranje kongresa'},
{id:'s2',f:'15:30',t:'17:00',ty:'plen',r:'Velika sala',h:'Reumatoidni artritis danas',k:[['PL 01','Da li možemo da izlečimo reumatoidni artritis?','Prof. dr Gorica Ristić, VMA, Beograd']]},
{id:'s3',f:'17:00',t:'17:30',ty:'br',h:'Pauza za kafu'},
{id:'s4',f:'19:15',t:'20:15',ty:'pos',r:'Hol',h:'Poster prezentacije I',x:'3 minuta izlaganja i 2 minuta diskusije po posteru.'}]},
{d:'Četvrtak',dt:'14. oktobar',th:'Spondiloartritisi',s:[
{id:'s5',f:'09:00',t:'10:30',ty:'usm',r:'Sala 2',h:'Usmena saopštenja I, US 01 do US 06',x:'10 minuta izlaganja i 5 minuta diskusije po radu.'},
{id:'s6',f:'11:00',t:'13:00',ty:'plen',r:'Velika sala',h:'Spondiloartritisi: šta je cilj terapije',k:[['PL 02','Inflamacija, glavna terapijska meta','Prof. dr Marijana Šefik Bukilica, Institut za reumatologiju, Beograd'],['PL 03','Kontrola bola, glavni cilj terapije','Prof. dr Aleksandra Lučić Tomić, UKC Kragujevac'],['PL 04','Usporavanje radiografske progresije','Predavač će biti objavljen'],['PL 05','What are the main outcomes in patients with axSpA?','Gost iz inostranstva, na engleskom']]},
{id:'s7',f:'13:00',t:'14:30',ty:'br',h:'Radni ručak i izložba'},
{id:'s8',f:'16:40',t:'17:10',ty:'usm',r:'Sala 2',h:'Usmena saopštenja II, US 07 i US 08'},
{id:'s9',f:'17:40',t:'18:55',ty:'pos',r:'Hol',h:'Poster prezentacije II',x:'Svi posteri su objavljeni u Zborniku radova.'}]},
{d:'Petak',dt:'15. oktobar',th:'Miopatije i vaskulitisi',s:[
{id:'s10',f:'09:00',t:'11:00',ty:'plen',r:'Velika sala',h:'Inflamatorne miopatije',k:[['PL 06','Nova klasifikacija inflamatornih miozitisa i imunoserološka obrada','Predavač će biti objavljen'],['PL 07','Značaj biopsije za dijagnozu i terapiju miozitisa','Predavač će biti objavljen']]},
{id:'s11',sh:'Program ORS-a',f:'10:00',t:'12:00',ty:'ors',r:'Sala 3',h:'ORS: registracija i otvaranje programa za pacijente'},
{id:'s12',f:'11:30',t:'12:30',ty:'plen',r:'Velika sala',h:'Vaskulitisi',k:[['PL 08','ANCA vaskulitisi: od dijagnoze do održavanja remisije','Predavač će biti objavljen']]},
{id:'s13',f:'12:40',t:'13:10',ty:'usm',r:'Sala 2',h:'Usmena saopštenja III, US 09 i US 10'},
{id:'s14',f:'15:00',t:'17:00',ty:'zaj',r:'Velika sala',h:'Zajednička sesija UReS i ORS',x:'Lekari i pacijenti zajedno: pitanja iz svakodnevnog života sa reumatskom bolešću.'}]},
{d:'Subota',dt:'16. oktobar',th:'Izazovi iz prakse',s:[
{id:'s15',f:'09:00',t:'10:30',ty:'usm',r:'Velika sala',h:'Izazovi iz prakse: prikazi slučajeva'},
{id:'s16',f:'10:30',t:'11:15',ty:'plen',r:'Velika sala',h:'Prevencija infekcija i vakcinacija kod inflamatornih reumatskih bolesti',k:[['PL 09','Vakcinacija pre i tokom biološke terapije','Predavač će biti objavljen']]},
{id:'s17',sh:'Radionica ORS-a',f:'10:00',t:'12:00',ty:'ors',r:'Sala 3',h:'ORS: radionica o fizičkoj aktivnosti'},
{id:'s18',f:'11:15',t:'11:45',ty:'usm',r:'Sala 2',h:'Usmena saopštenja IV, US 11 i US 12'},
{id:'s19',f:'13:00',t:'14:00',ty:'op',r:'Velika sala',h:'Dodela nagrada i zatvaranje kongresa'}]}];
for(const day of D)day.s.sort((a,b)=>a.f.localeCompare(b.f));

/* teme kongresa: traka na početnoj i izbor teme u prijavi sažetka */
const TOPICS=['Reumatoidni artritis','Spondiloartritisi','Psorijazni artritis','Inflamatorne miopatije','Vaskulitisi','Sistemski lupus','Sistemska skleroza','Giht','Osteoporoza','Vakcinacija','Biološka terapija','Fizička aktivnost','Izazovi iz prakse'];
/* kome je namenjen: [naslov, tekst, tekst linka, adresa]; ikone su u app.js (AUD_ICO) */
const AUD=[
['Reumatolozi','Plenarna predavanja o novim smernicama, diskusija sa kolegama i nagrade za naučni doprinos između dva kongresa.','Program','#program'],
['Specijalizanti i mladi lekari','Prilika da prvi put izložite rad usmeno ili na posteru. Posebna nagrada za istraživače do 40 godina.','Prijava sažetka','#sazeci'],
['Lekari interne i opšte prakse','Kako na vreme prepoznati inflamatornu reumatsku bolest i kada pacijenta uputiti reumatologu.','Kotizacija','#cene'],
['Medicinske sestre i fizioterapeuti','Praktične sesije o terapiji, vakcinaciji i fizičkoj aktivnosti. Akreditacija za medicinske sestre, do 8 bodova.','Kotizacija','#cene'],
['Pacijenti i članovi ORS-a','Dvodnevni program za pacijente, radionica o fizičkoj aktivnosti i zajednička sesija sa lekarima. Paket uključuje prevoz.','ORS paket','#ukljuceno'],
['Farmaceutske kompanije','Izložbeni prostor, satelitski simpozijumi i oglasi u Zborniku radova kroz zlatni, srebrni ili bronzani paket.','Za sponzore','#sponzorstvo']];
/* novosti: [datum, naslov (HTML), kratak tekst, tekst linka, adresa] */
const NEWS=[
['7. decembar 2026.','Sačuvajte datum: <span class="nowrap">13–16. oktobar 2027.</span>','Kongres se ponovo održava u hotelu Zepter u Vrnjačkoj Banji. Program počinje u sredu u 15:00.','Rokovi','#rokovi'],
['24. novembar 2026.','Prijava sažetaka otvara se 1. marta','Rok je 25. avgust 2027. Uputstvo za pisanje sažetka i šablon za poster objavićemo u februaru.','Sažeci','#faq'],
['10. novembar 2026.','Rezervisan blok soba za učesnike','Hoteli Zepter, Fontana i Tonanti drže sobe po kongresnoj ceni do 1. septembra 2027.','Smeštaj','#hoteli']];
/* česta pitanja: [pitanje, odgovor (HTML), id za direktan link (nije obavezan)] */
const FAQ=[
['Kako se prijavljujem i kada je prijava potvrđena?','<p>Prijava je moguća isključivo preko sajta kongresa. Registracija je potvrđena kada uplatite kotizaciju; potvrda stiže na e-mail. Članovi ORS-a imaju posebnu prijavu.</p>'],
['Kako i kome plaćam?','<p>Uplata ide preko tehničkog organizatora Mondorama doo Niš, u dinarskoj protivvrednosti po srednjem kursu NBS na dan uplate. Broj računa i poziv na broj stižu u potvrdi prijave.</p>'],
['Da li je PDV uračunat u cenu?','<p>Cene paketa sa smeštajem uključuju PDV. Za kotizaciju PDV se ne iskazuje, po članu 35, stav 7 Zakona o PDV-u, pa je iznos koji vidite i iznos koji plaćate.</p>'],
['Gde je smeštaj i kako se dodeljuju sobe?','<p>Smeštaj je u hotelima Zepter, Fontana i Tonanti (4*), u dvokrevetnim sobama sa doručkom. Sobe se dodeljuju po redosledu prijave i uplate. Kongresne sale su u hotelu Zepter, sa kapacitetom do 1.400 mesta.</p>'],
['Kako da stignem u Vrnjačku Banju?','<p>Vrnjačka Banja je oko 200 km od Beograda, 25 km od Kraljeva i 110 km od Niša. Za članove ORS-a organizovan je prevoz iz Beograda, Novog Sada, Niša i Kragujevca. Učesnici sa ID karticom parkiraju besplatno na parkingu hotela Zepter.</p>'],
['Kako dobijam bodove i sertifikat?','<p>Posle kongresa popunite evaluacioni list i sertifikat stiže na e-mail koji ste ostavili pri prijavi. Broj bodova zavisi od vrste učešća:</p><ul><li>predavač 13</li><li>usmeno saopštenje 11</li><li>poster prezentacija 9</li><li>pasivno učešće 8</li></ul><p>Evidencioni broj akreditacije: A-1-1412/27.</p>'],
['Kako prijavljujem sažetak i kako izgleda izlaganje?','<p>Sažetak šaljete preko sajta do 25. avgusta 2027. Usmeno saopštenje traje 10 minuta uz 5 minuta diskusije, poster 3 minuta uz 2 minuta diskusije. Prezentacije pripremite u PowerPointu, format 16:9, i predajte tehničkoj službi najkasnije sat pre sesije. Svi posteri se štampaju u Zborniku radova.</p>'],
['Mogu li da otkažem registraciju?','<p>Da, pismenim otkazom. Povraćaj zavisi od toga koliko dana pre kongresa otkažete:</p><ul><li>29 do 20 dana: 80%</li><li>19 do 15 dana: 60%</li><li>14 do 10 dana: 20%</li><li>9 do 6 dana: 10%</li><li>5 dana ili manje: bez povraćaja</li></ul>'],
['Koje se nagrade dodeljuju?','<p>Za najbolju usmenu prezentaciju, najbolji poster, najbolji prikaz slučaja u sesiji „Izazovi iz prakse“, najveći doprinos između dva kongresa (do 40 i preko 40 godina) i plaketa za životno delo. Prijave za doprinos šaljete na ures@ures.org.rs do 30. septembra 2027.</p>'],
['Kako naša kompanija može da bude sponzor?','<p>Postoje zlatni, srebrni i bronzani paket, sa simpozijumom od 40 minuta, izložbenim prostorom od 12 do 20 m² i oglasima u Zborniku radova. Moguć je i zakup pojedinačnog termina, štanda od 4 m² ili oglasa. Zlatni sponzor prvi bira poziciju štanda. Kontakt: office@mondorama.rs.</p>','faq-sponzori']];
