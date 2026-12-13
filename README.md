# Sajt kongresa UReS/ORS 2027

Statički sajt kongresa Udruženja reumatologa Srbije i Udruženja obolelih od reumatskih bolesti Srbije.
Sadržaj (datumi, rokovi, kotizacije, program, predavači, vesti, česta pitanja, smeštaj, sponzori, SEO) organizator
menja u **Pages CMS-u**, bez programiranja. Postavka je ista kao za ORS sajt (`stefanbaleksic/ors-website`).

- Probna adresa: https://ures-ors-sajt.stefanbaleksic.com (Cloudflare Worker `ures-ors-sajt`)
- CMS: https://ures-ors-cms.stefanbaleksic.com (Pages CMS 3 u izgledu kongresa, poseban repo [ures-ors-cms](https://github.com/stefanbaleksic/ures-ors-cms))
- Uputstvo za urednike i za uključivanje objave: [CMS.md](CMS.md)

## Struktura

| Putanja | Šta je |
|---|---|
| `sajt/` | izvorni kod: `index.html`, `css/` (18 modula), `js/`, `fonts/`, `img/`. Slike iz CMS-a idu u `sajt/img/cms/`, dokumenti u `sajt/dokumenti/` |
| `sadrzaj/` | sadržaj iz CMS-a: `kongres.json`, `rokovi.json`, `kotizacije.json`, `program.json`, `odbori.json`, `faq.json`, `smestaj.json`, `arhiva.json`, `sponzori.json`, `stranice/<id>.json`, `vesti/*.md` |
| `.pages.yml` | obrasci u CMS-u (koja polja, kojim redom, sa kojim objašnjenjem) |
| `alati/build.py` | od `sajt/` + `sadrzaj/` pravi gotov sajt u `dist/` |
| `alati/seo.py` | SEO i bezbednost: `<head>` po stranici, JSON-LD, robots, sitemap, llms.txt, security.txt, `_headers` (CSP) |
| `objava/` | Cloudflare (`wrangler.jsonc` za sajt, `wrangler-nacrt.jsonc` za probnu granu) i stranica 404 |
| `.github/workflows/` | `objava.yml` (pravi i objavljuje posle svake izmene i svake noći), `objavi-nacrt.yml` (dugme u CMS-u) |
| (CMS) | Pages CMS je u posebnom repou [stefanbaleksic/ures-ors-cms](https://github.com/stefanbaleksic/ures-ors-cms), vidi njegov `UPUTSTVO.md` |

## Lokalno

    pip install -r alati/requirements.txt
    python3 alati/build.py --provera   # samo proveri sadržaj
    python3 alati/build.py             # napravi dist/
    cd dist && python3 -m http.server  # http://localhost:8000

## Kako sadržaj stiže na stranicu

1. `build.py` proveri sadržaj (datumi, jedinstvene oznake sesija, redosled rokova). Greška zaustavlja objavu, a sajt
   ostaje kakav je bio.
2. Napravi `js/data.js` (konstante `D`, `TY`, `TAG`, `TOPICS`, `AUD`, `NEWS`, `FAQ`, istog oblika kao u prototipu) i
   `js/podaci.js` (`window.KONGRES`: sav sadržaj, plus `nizovi` u obliku koji koriste `pages.js` i `reg.js`).
   Skripte sajta čitaju `KONGRES.nizovi.X || primer`, pa isti kod radi i u prototipu bez CMS-a.
3. Upiše tekstove u `index.html`: heroj, traka rokova (status po današnjem datumu), naslovi svih sekcija i stranica,
   misija, reč dobrodošlice, ishodi, brojke, kartice kotizacije, kontakti, pokrovitelji i sponzori.
4. `seo.py` napravi `dist/`: po jedna `index.html` za `/`, `/program/`, `/registracija/`, `/predavaci/`, `/smestaj/`,
   `/arhiva/`, `/sponzorstvo/`, `/en/`, svaka sa svojim naslovom, opisom, Open Graph karticom i JSON-LD-om.

Šta je još u kodu, a ne u CMS-u: raspored štandova na planu hola (status štanda jeste u CMS-u), shematske mape,
tekstovi obrazaca za registraciju i sažetke, uputstvo za predavače i tekstovi na engleskoj stranici osim programa.
