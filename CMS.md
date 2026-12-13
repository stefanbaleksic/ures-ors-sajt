# Uređivanje sajta kongresa (Pages CMS)

Sav sadržaj sajta menja se na **https://ures-ors-cms.stefanbaleksic.com**, kroz obrasce, bez otvaranja koda.
Svako čuvanje je jedna izmena (commit) u ovom repou; za dva do tri minuta sajt se sam ponovo napravi i objavi.

## Šta gde menjate

| U meniju CMS-a | Šta se menja na sajtu |
|---|---|
| **Kongres (osnovni podaci)** | naziv, datumi i satnica početka (odbrojavanje, kalendar, Google), mesto i koordinate, organizatori, kontakti, akreditacija i bodovi, linkovi na formulare Mondorame, društvene mreže, podrazumevani SEO, uključivanje indeksiranja |
| **Rokovi** | traka „Ključni rokovi“ na početnoj i spisak rokova sa statusom na stranici Registracija |
| **Program i predavači › Program** | dani, sesije, sale, predavanja i predavači (sažetak, biografija, fotografija), teme kongresa |
| **Program i predavači › Odbori** | organizacioni i naučni odbor |
| **Kotizacije i paketi** | cene (rana, redovna, na licu mesta), rokovi cena, šta je uključeno, paketi sa smeštajem, ORS kotizacije |
| **Novosti** | jedna vest = jedan fajl; tri najnovije istaknute stoje na početnoj |
| **Česta pitanja** | pitanja i odgovori (odgovor ima editor sa podebljanim tekstom, listama i linkovima) |
| **Smeštaj i putovanje** | hoteli, cene noćenja, rok bloka soba, „Kako stići“ |
| **Arhiva i nagrade** | prethodni kongresi (program i zbornik u PDF-u), dobitnici nagrada |
| **Pokrovitelji i sponzori** | pokrovitelji, sponzori po rangu sa logotipom, tabela paketa, statusi štandova, pojedinačne stavke |
| **Stranice (SEO i naslovi)** | za svaku stranicu: naslov i opis za Google, slika za deljenje, vrh stranice, naslovi sekcija; na početnoj i misija, reč dobrodošlice, ishodi, brojke |

### Pravila pisanja

- **Naslovi:** „|“ je novi red, a reč između zvezdica je istaknuta kurzivom u kobalt boji.
  `Četiri dana. | Pet tematskih *celina*.` → „Četiri dana.“ / „Pet tematskih *celina*.“
- **Misija na početnoj:** `*fraza*` je podebljana.
- **Datumi** se biraju u kalendaru; vreme se piše kao `15:00`.
- **Oznake sesija** (`s1`, `s2`…) i **oznake kategorija** (`spec`, `stud`…) ne menjajte posle objave: po njima posetioci
  čuvaju „Moj raspored“, a dugmad „Registruj se“ biraju kategoriju. Nova sesija dobija sledeći slobodan broj.
- **Sekcije** stranica se ne dodaju ni brišu u CMS-u (to je deo koda), menja se samo njihov tekst.
- **Slike**: logotipi u SVG-u ili PNG-u sa providnom pozadinom; slika za deljenje 1200 × 630 px.
- **SEO opis** do 160 znakova; CMS ne dozvoljava duži.

### Nacrt i objava

Gore levo u CMS-u izaberite granu **nacrt** kad želite da izmene prvo vidite na probnoj adresi
(`ures-ors-sajt-nacrt.<nalog>.workers.dev`, ne indeksira se). Kad je sve u redu, u bočnom meniju kliknite
**Objavi nacrt na sajt**. Izmene na grani **main** idu odmah na sajt.

Ako objava ne uspe (npr. dve sesije sa istom oznakom), sajt ostaje kakav je bio, a na GitHub-u se otvara Issue
„Objava sajta nije uspela“ sa porukom šta treba ispraviti; GitHub vlasniku šalje mejl.

## Uključivanje (jednom, radi vlasnik)

1. **Repo.** Ovaj folder (bez `dist/` i `build/`) postaje repo na GitHub-u, npr. `stefanbaleksic/ures-ors-sajt` (privatan).
2. **Cloudflare ključ.** Cloudflare › My Profile › API Tokens › Create Token › šablon „Edit Cloudflare Workers“.
   Na GitHub-u: Settings › Secrets and variables › Actions › Secrets: `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID`.
3. **Uključiti objavu.** Isto mesto, kartica Variables: `OBJAVA_UKLJUCENA` = `da`.
   Prva objava napravi Worker `ures-ors-sajt` i poddomen `ures-ors-sajt.stefanbaleksic.com` (DNS i sertifikat sami).
4. **Grana nacrt.** Na GitHub-u napravite granu `nacrt` od `main` (Branches › New branch).
5. **CMS.** Postavite Pages CMS po `UPUTSTVO.md` iz repoa [ures-ors-cms](https://github.com/stefanbaleksic/ures-ors-cms) (ili koristite postojeći ORS CMS, vidi tamo) i dodajte ovaj repo.

### Pravi domen i indeksiranje

Kad kongres dobije svoj domen: dodajte ga u `objava/wrangler.jsonc` (`routes`), u CMS-u promenite **Adresa sajta**
i uključite **Pretraživači smeju da indeksiraju sajt**. Do tada svaka stranica ima `noindex`, a `robots.txt` i `_headers`
to isto kažu. Posle toga Search Console i Bing, kao u ORS `SEO.md`.

## Napomene

- Polja koja CMS ne poznaje ostaju u fajlu pri čuvanju (`settings.content.merge` u `.pages.yml`), pa ručne dopune
  u JSON-u ne nestaju kad urednik sačuva obrazac.
- `.pages.yml` je proveren validatorom Pages CMS-a 3.0.1: bez grešaka, i nijedno polje iz `sadrzaj/` se ne gubi pri čuvanju.
- Novi obrazac (npr. nova lista na sajtu): podatak se doda u `sadrzaj/`, polje u `.pages.yml`, a prikaz u `alati/build.py`
  (renderer u `RENDERI`) ili u skriptu sajta preko `window.KONGRES`.
