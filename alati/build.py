#!/usr/bin/env python3
"""Pravi sajt kongresa iz izvornog koda (sajt/) i sadržaja iz CMS-a (sadrzaj/).

    python3 alati/build.py            # pravi dist/
    python3 alati/build.py --provera  # samo proverava sadržaj, ništa ne piše

Šta radi, redom:
  1. učita i proveri sadržaj (datumi, oznake sesija, obavezna polja); greška zaustavlja objavu;
  2. kopira sajt/ u build/izvor/ i tamo napravi js/data.js (konstante D, TY, TAG, TOPICS, AUD, NEWS, FAQ,
     iste kao u prototipu) i js/podaci.js (window.KONGRES: ceo sadržaj + nizovi u obliku pages.js i reg.js);
  3. upiše tekstove iz CMS-a u build/izvor/index.html (heroj, rokovi, naslovi sekcija, kotizacija, sponzori…).
     Ako neki deo stranice više ne postoji (npr. promenjen HTML), build to samo javi, ne pada;
  4. alati/seo.py od toga napravi dist/: po jedna index.html za svaku stranicu sa svojim SEO-om i JSON-LD-om,
     CSS u jednom fajlu, _headers (CSP), robots.txt, sitemap.xml, llms.txt, security.txt, 404.
     Sa NACRT=1 (grana nacrt) indeksiranje je uvek isključeno.

Pravila za tekst iz CMS-a: „|“ u naslovu je novi red, *reč* je istaknuto (kurziv u naslovu, podebljano u misiji).
Sav tekst se escapuje; HTML je dozvoljen samo u odgovorima na česta pitanja (rich-text iz CMS-a).
Potrebno: Python 3.11+, beautifulsoup4.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import os
import re
import shutil
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parent))
import seo  # noqa: E402  SEO i bezbednost (head, JSON-LD, robots, sitemap, _headers, dist po stranicama)

KOREN = Path(__file__).resolve().parent.parent
IZVOR = KOREN / 'sajt'            # izvorni kod sajta (HTML, CSS, JS, fontovi, slike)
SADRZAJ = KOREN / 'sadrzaj'       # sadržaj iz CMS-a
PRIPREMA = KOREN / 'build' / 'izvor'  # sajt/ + generisani podaci i tekstovi; ulaz za seo.py
DIST = KOREN / 'dist'             # gotov sajt za Cloudflare
PUTANJE = {'pocetna': '/', 'en': '/en/'}  # ostale stranice: /<id>/

UPOZORENJA: list[str] = []
GRESKE: list[str] = []


# ---------------------------------------------------------------- pomoćne funkcije

MESECI = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar']
MESECI_GEN = ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra']
DANI = ['Ponedeljak', 'Utorak', 'Sreda', 'Četvrtak', 'Petak', 'Subota', 'Nedelja']


def datum(s: str) -> dt.date:
    return dt.date.fromisoformat(str(s)[:10])


def dan_mesec(d: dt.date, padez: str = 'nom') -> str:
    """13. oktobar / 13. oktobra"""
    return f'{d.day}. {(MESECI if padez == "nom" else MESECI_GEN)[d.month - 1]}'


def pun_datum(d: dt.date, padez: str = 'nom') -> str:
    return f'{dan_mesec(d, padez)} {d.year}'


def e(s) -> str:
    """Escapuje tekst iz CMS-a za HTML."""
    return html.escape(str(s or ''), quote=True)


def oznake(s: str, tag: str = 'em', klasa: str = 'accent') -> str:
    """Tekst sa „|“ i *istaknutim* u HTML (posle escapovanja)."""
    t = e(s)
    attr = f' class="{klasa}"' if klasa else ''
    t = re.sub(r'\*([^*]+)\*', rf'<{tag}{attr}>\1</{tag}>', t)
    return re.sub(r'\s*\|\s*', '<br>', t)


def eur(n) -> str:
    if n is None:
        return ''
    return (f'{n:,.0f}' if float(n).is_integer() else f'{n:,.2f}').replace(',', '.') + ' €'


def ucitaj(ime: str):
    putanja = SADRZAJ / ime
    try:
        return json.loads(putanja.read_text(encoding='utf8'))
    except Exception as ex:  # neispravan JSON zaustavlja objavu
        GRESKE.append(f'{ime}: {ex}')
        return {}


def ucitaj_vesti() -> list[dict]:
    """sadrzaj/vesti/*.md: YAML front matter (jednostavan, ključ: vrednost) + tekst."""
    vesti = []
    for f in sorted((SADRZAJ / 'vesti').glob('*.md')):
        tekst = f.read_text(encoding='utf8')
        m = re.match(r'^---\n(.*?)\n---\n?(.*)$', tekst, re.S)
        if not m:
            GRESKE.append(f'vesti/{f.name}: nema zaglavlja ---')
            continue
        v = {'fajl': f.name, 'body': m[2].strip()}
        for red in m[1].splitlines():
            if ':' not in red or red.startswith(' '):
                continue
            k, _, val = red.partition(':')
            val = val.strip()
            try:
                v[k.strip()] = json.loads(val) if val[:1] in '"[{' or val in ('true', 'false', 'null') else val
            except json.JSONDecodeError:
                v[k.strip()] = val.strip('"\'')
        vesti.append(v)
    vesti.sort(key=lambda v: str(v.get('datum', '')), reverse=True)
    return vesti


# ---------------------------------------------------------------- provera sadržaja

def proveri(S: dict) -> None:
    k = S['kongres']
    for polje in ('naziv', 'datum_od', 'datum_do', 'vreme_od', 'datum_tekst', 'url_sajta'):
        if not k.get(polje):
            GRESKE.append(f'kongres.json: nedostaje „{polje}“')
    try:
        if datum(k['datum_do']) < datum(k['datum_od']):
            GRESKE.append('kongres.json: poslednji dan je pre prvog')
    except Exception:
        GRESKE.append('kongres.json: datumi nisu u obliku 2027-10-13')

    vidjeni = set()
    for d in S['program'].get('dani', []):
        for s in d.get('sesije', []):
            if s['id'] in vidjeni:
                GRESKE.append(f'program.json: oznaka sesije {s["id"]} se ponavlja (mora biti jedinstvena)')
            vidjeni.add(s['id'])
            if s.get('od', '') >= s.get('do', '99'):
                UPOZORENJA.append(f'program.json: sesija {s["id"]} „{s["naslov"]}“ se završava pre nego što počne')

    kt = S['kotizacije']
    if kt and datum(kt['redovna_do']) < datum(kt['rana_do']):
        GRESKE.append('kotizacije.json: redovna cena ističe pre rane')
    for st in S['stranice'].values():
        if len(st.get('seo_opis', '')) > 160:
            UPOZORENJA.append(f'stranice/{st.get("id")}.json: SEO opis duži od 160 znakova')


# ---------------------------------------------------------------- js/data.js i js/podaci.js

def predavac_tekst(p: dict) -> str:
    if p.get('iz_inostranstva') and not p.get('predavac'):
        return 'Gost iz inostranstva' + (', na engleskom' if p.get('jezik') == 'en' else '')
    if not p.get('predavac'):
        return 'Predavač će biti objavljen'
    return ', '.join(x for x in (p['predavac'], p.get('ustanova')) if x)


def data_js(S: dict) -> str:
    P = S['program']
    vrste = [v for v in P.get('vrste', []) if v['id'] != 'br']
    TY = {v['id']: v['naziv'] for v in vrste}
    TAG = {v['id']: v.get('boja', 'gray') for v in vrste}
    D = []
    for d in P.get('dani', []):
        dd = datum(d['datum'])
        sesije = []
        for s in d.get('sesije', []):
            x = {'id': s['id']}
            if s.get('kratak_naziv'): x['sh'] = s['kratak_naziv']
            x.update({'f': s['od'], 't': s['do'], 'ty': s['vrsta']})
            if s.get('sala'): x['r'] = s['sala']
            x['h'] = s['naslov']
            if s.get('napomena'): x['x'] = s['napomena']
            if s.get('predavanja'):
                x['k'] = [[p.get('oznaka', ''), p['naslov'], predavac_tekst(p)] for p in s['predavanja']]
            sesije.append(x)
        D.append({'d': DANI[dd.weekday()], 'dt': dan_mesec(dd), 'th': d['tema'], 's': sesije})
    poc = S['stranice'].get('pocetna', {})
    AUD = [[a['grupa'], a.get('tekst', ''), a.get('link_tekst', ''), a.get('link', '')] for a in poc.get('za_koga', [])]
    NEWS = [[pun_datum(datum(v['datum'])) + '.', e(v['naslov']), e(v.get('izvod', '')), v.get('oznaka', ''), v.get('link', '')]
            for v in S['vesti'] if v.get('istaknuto', True)][:3]
    FAQ = [[q['pitanje'], q['odgovor']] + ([q['id']] if q.get('id') else []) for q in S['faq'].get('pitanja', [])]
    j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    return (
        '/* PODACI: program, publika, pitanja, novosti.\n'
        '   GENERISANO iz sadrzaj/ (alati/build.py). Ne menjati ručno: izmene idu kroz CMS. */\n'
        f'const TY={j(TY)};\nconst TAG={j(TAG)};\nconst D={j(D)};\n'
        'for(const day of D)day.s.sort((a,b)=>a.f.localeCompare(b.f));\n\n'
        f'const TOPICS={j(P.get("teme", []))};\nconst AUD={j(AUD)};\nconst NEWS={j(NEWS)};\nconst FAQ={j(FAQ)};\n'
    )


def iso_sa_zonom(d: str, v: str, zona: str) -> str:
    sat, minut = (int(x) for x in (v or '00:00').split(':'))
    return dt.datetime.combine(datum(d), dt.time(sat, minut), ZoneInfo(zona or 'Europe/Belgrade')).isoformat()


def nizovi(S: dict) -> dict:
    """Isti oblici kao konstante u pages.js i reg.js prototipa, da se kod menja što manje."""
    kt, sm, ar, sp, rk = S['kotizacije'], S['smestaj'], S['arhiva'], S['sponzori'], S['rokovi']
    rana, redovna = datum(kt['rana_do']), datum(kt['redovna_do'])
    return {
        'HOT': [[h['naziv'], h.get('opis', ''), h.get('do_sala', ''), h.get('cena_nocenja', '')] for h in sm.get('hoteli', [])],
        'RT': [[r.get('ikona', 'car'), r['naslov'], r.get('tekst', '')] for r in sm.get('putevi', [])],
        'YR': [[y['godina'], y.get('mesto', ''), y.get('teme', '')] + ([y['sajt']] if y.get('sajt') else []) for y in ar.get('kongresi', [])],
        'AW': [[a['naziv']] + ([a['napomena']] if a.get('napomena') else []) for a in ar.get('nagrade', [])],
        'AB': [[a['grupa'], a['udeo']] for a in sp.get('publika', [])],
        'PK': [[r['stavka'], r.get('zlatni', ''), r.get('srebrni', ''), r.get('bronzani', '')] for r in sp.get('paketi', {}).get('redovi', [])],
        'BO_STATUS': {b['oznaka']: b.get('status', 'free') for b in sp.get('standovi', [])},
        'IT': [[i['stavka'], i.get('cena', '')] for i in sp.get('pojedinacno', [])],
        'EN': [[d.get('dan', ''), d.get('datum', ''), d.get('tema', ''), d.get('vreme', '')] for d in S['stranice'].get('en', {}).get('dani', [])],
        'DL': [[r['naziv'], r.get('od') or None, r.get('do') or None] for r in rk.get('rokovi', [])],
        'CAT': [{k2: v for k2, v in {
            'id': c['id'], 'n': c['naziv'], 'd': c.get('opis', ''), 'p': [c.get('rana'), c.get('redovna'), c.get('na_licu_mesta')],
            'lic': 1 if c.get('broj_licence') else None, 'proof': 1 if c.get('potvrda_ustanove') else None,
            'dinner': c.get('vecera_doplata'), 'stay': c.get('smestaj_cena'), 'single': c.get('doplata_jednokrevetna'),
            'trans': 1 if c.get('prevoz') else None}.items() if v is not None} for c in kt.get('kategorije', [])],
        'PER': [f'Važi rana cena, za uplatu do {pun_datum(rana, "gen")}.', f'Važi redovna cena, do {pun_datum(redovna, "gen")}.', 'Cena na licu mesta.'],
        'RANA_DO': kt['rana_do'], 'REDOVNA_DO': kt['redovna_do'], 'RATE': kt.get('kurs_primer'),
    }


def podaci_js(S: dict) -> str:
    k = dict(S['kongres'])
    k['pocetak'] = iso_sa_zonom(k['datum_od'], k.get('vreme_od'), k.get('vremenska_zona'))
    k['kraj'] = iso_sa_zonom(k['datum_do'], k.get('vreme_do') or '23:59', k.get('vremenska_zona'))
    sve = {**S, 'kongres': k, 'nizovi': nizovi(S), 'generisano': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')}
    return ('/* GENERISANO iz sadrzaj/ (alati/build.py): ceo sadržaj kongresa za skripte sajta. Ne menjati ručno. */\n'
            'window.KONGRES=' + json.dumps(sve, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n')


# ---------------------------------------------------------------- podaci za seo.py

def za_seo(S: dict, nacrt: bool = False):
    """Sadržaj iz CMS-a u oblik koji očekuje alati/seo.py: (kongres, kotizacije, stranice)."""
    k = dict(S['kongres'])
    url = k['url_sajta'].rstrip('/')
    k['pocetak'] = iso_sa_zonom(k['datum_od'], k.get('vreme_od'), k.get('vremenska_zona'))
    k['kraj'] = iso_sa_zonom(k['datum_do'], k.get('vreme_do') or '23:59', k.get('vremenska_zona'))
    k['organizatori'] = [{'naziv': f"{o['naziv']} ({o['skraceno']})" if o.get('skraceno') else o['naziv'], 'url': o.get('url', '')}
                         for o in k.get('organizatori', [])]
    k['registracija_url'] = k.get('registracija_url') or f'{url}/registracija/'
    k['sazeci_url'] = k.get('sazeci_url') or f'{url}/registracija/#sazeci'
    k['og_slika'] = k.get('seo', {}).get('og_slika') or '/img/cms/ures-ors-2027.jpg'
    k['opis'] = k.get('opis') or k.get('seo', {}).get('opis', '')
    k['opis_en'] = k.get('opis_en') or k['opis']
    k['indeksiranje'] = bool(k.get('indeksiranje')) and not nacrt   # probna adresa nikad u pretrazi
    b = k.get('bezbednost_kontakt') or (k.get('kontakti') or [{}])[0].get('email', '')
    k['bezbednost_kontakt'] = b if b.startswith(('mailto:', 'https:')) else f'mailto:{b}'
    kt = S['kotizacije']
    kot = {'valuta': kt.get('valuta', 'EUR'), 'rok_rane': kt['rana_do'],
           'kategorije': [{'id': c['id'], 'naziv': c['naziv'], 'naziv_en': c.get('naziv_en') or c['naziv'],
                           'cene': {'rana': c.get('rana'), 'redovna': c.get('redovna'), 'na_licu_mesta': c.get('na_licu_mesta')}}
                          for c in kt.get('kategorije', [])]}
    redosled = ['pocetna', 'program', 'registracija', 'predavaci', 'smestaj', 'arhiva', 'pravila', 'sponzorstvo', 'en']
    sve = []
    for pid in sorted(S['stranice'], key=lambda x: redosled.index(x) if x in redosled else 99):
        st = S['stranice'][pid]
        sve.append({'id': pid, 'putanja': PUTANJE.get(pid, f'/{pid}/'), 'jezik': 'en' if pid == 'en' else 'sr-Latn',
                    'seo_naslov': st.get('seo_naslov') or k.get('seo', {}).get('naslov') or k['naziv_kratko'],
                    'seo_opis': st.get('seo_opis') or k['opis'], 'og_slika': st.get('og_slika') or ''})
    return k, kot, sve


# ---------------------------------------------------------------- upis tekstova u index.html

def deo(ime):
    """Dekorator: ako renderer ne nađe svoj deo stranice, build samo upozori."""
    def omot(f):
        def radi(soup, S):
            try:
                f(soup, S)
            except Exception as ex:
                UPOZORENJA.append(f'index.html, {ime}: nije upisano ({type(ex).__name__}: {ex})')
        return radi
    return omot


def tekst_u(el, tekst: str, gde: str = '') -> None:
    """Upisuje čist tekst; ako element ima link ili drugi tag, menja samo prvi deo teksta i čuva tagove."""
    if el is None or not tekst:
        return
    if el.find(True) is None:
        el.string = tekst
        return
    prvi = next((c for c in el.contents if isinstance(c, str) and c.strip()), None)
    if prvi is not None and len(el.find_all(True)) == len(el.find_all(['svg', 'use', 'span'])):
        prvi.replace_with(tekst)  # npr. link sa ikonom i skrivenim „(novi prozor)“
    else:
        UPOZORENJA.append(f'index.html{gde}: tekst sadrži link, menja se u kodu (sajt/index.html)')


def zameni_sadrzaj(el, html_str: str) -> None:
    el.clear()
    for c in list(BeautifulSoup(html_str, 'html.parser').contents):
        el.append(c)


IKONA = '<svg class="ico" width="16" height="16" aria-hidden="true"><use href="#i-{}"/></svg>'


@deo('head')
def u_head(soup, S):
    """podaci.js mora da se učita pre ostalih skripti (naslov, opis i JSON-LD pravi alati/seo.py)."""
    if not soup.find('script', src=re.compile(r'js/podaci\.js')):
        prva = soup.find('script', src=re.compile(r'js/data\.js'))
        if prva:
            prva.insert_before(soup.new_tag('script', src='js/podaci.js'))


@deo('heroj početne')
def heroj_pocetne(soup, S):
    k = S['kongres']
    tagovi = soup.select('.hero__tags .cds--tag__label')
    if len(tagovi) >= 2:
        tagovi[0].string, tagovi[1].string = k.get('nadnaslov', ''), k.get('izdanje', '')
    reci = k['naziv'].rsplit(' ', 1)
    zameni_sadrzaj(soup.select_one('#v-home h1'), f'{e(reci[0])} <em class="accent">{e(reci[-1])}</em>' if len(reci) == 2 else e(k['naziv']))
    org = ' i '.join(f'{o["naziv"]} ({o["skraceno"]})' if o.get('skraceno') else o['naziv'] for o in k.get('organizatori', []))
    soup.select_one('.hero__org').string = org
    mesto = k['mesto']
    soup.select_one('.hero__when').string = f'{k["datum_tekst"]} · {mesto["grad"]}, {mesto["naziv"][:1].lower() + mesto["naziv"][1:]}'
    panel = soup.select_one('.hero__panel')
    ak = k.get('akreditacija', {})
    # brojač: „Do otvaranja“ + datum i sat otvaranja
    cd = panel.select_one('.cd__date')
    if cd:
        cd.string = f'{pun_datum(datum(k["datum_od"]), "nom")}, {k["vreme_od"]}'
    sub = panel.select_one('.cd__sub span')
    if sub and ak.get('ustanova'):
        sub.string = f'akreditacija {ak["ustanova"]}'.replace('akreditacija Zdravstveni savet Srbije', 'akreditacija Zdravstvenog saveta Srbije')
    zameni_sadrzaj(panel.select_one('dl.points'), ''.join(f'<dt>{e(b["uloga"])}</dt><dd>{e(b["bodovi"])}</dd>' for b in ak.get('bodovi', [])))
    foot = panel.select_one('.cd__foot')
    if foot:
        foot.string = f'Evidencioni broj {ak.get("evidencioni_broj", "")}'


@deo('rokovi na početnoj')
def rokovi(soup, S):
    danas = dt.date.today()
    ul = soup.select_one('#rokovi ul.cds--progress')
    redovi, trenutni = [], False
    for r in S['rokovi'].get('rokovi', []):
        if not r.get('na_pocetnoj', True):
            continue
        od, do = (datum(r[x]) if r.get(x) else None for x in ('od', 'do'))
        kraj = do or od
        if r.get('prikaz'):
            kada = r['prikaz']
        elif od and do and od.month == do.month and od.year == do.year and r['naziv'] == 'Kongres':
            kada = S['kongres']['datum_tekst']
        elif do and od and do != od and r['naziv'] != 'Otvaranje prijava':
            kada = f'do {pun_datum(do, "gen")}'
        else:
            kada = pun_datum(od or do) if (od or do) else ''
        if kraj and kraj < danas:
            st, ik = 'complete', 'done'
        elif not trenutni:
            st, ik, trenutni = 'current', 'now', True
        else:
            st, ik = 'incomplete', 'todo'
        tekuci = ' aria-current="step"' if st == 'current' else ''
        redovi.append(
            f'<li class="cds--progress-step cds--progress-step--{st}"{tekuci}><div class="cds--progress-step-button cds--progress-step-button--unclickable">'
            f'<svg class="ico" width="16" height="16"><use href="#i-{ik}"/></svg><div class="cds--progress-text"><p class="cds--progress-label">{e(r["naziv"])}</p>'
            f'<p class="cds--progress-optional">{e(kada)}</p></div><span class="cds--progress-line"></span></div></li>')
    zameni_sadrzaj(ul, '\n'.join(redovi))


@deo('naslovi stranica i sekcija')
def naslovi(soup, S):
    for pid, st in S['stranice'].items():
        view = soup.select_one(f'div.view[data-page="{pid}"]')
        if view is None:
            UPOZORENJA.append(f'index.html: nema stranice data-page="{pid}"')
            continue
        if st.get('naslov_u_meniju'):
            view['data-title'] = st['naslov_u_meniju']
        h = st.get('heroj')
        if h and pid != 'pocetna':
            h1 = view.find('h1')
            if h1:
                blok = h1.find_parent('div')
                kp = blok.find('p', class_='kicker')
                tekst_u(kp, h.get('kicker'), f' #{pid}')
                zameni_sadrzaj(h1, oznake(h['naslov']))
                lp = blok.find('p', class_='lead')
                tekst_u(lp, h.get('uvod'), f' #{pid}')
            hf = view.find('dl', class_='hero-facts')
            if hf and h.get('cinjenice'):
                zameni_sadrzaj(hf, ''.join(f'<div><dt>{e(c.get("oznaka"))}</dt><dd>{e(c["vrednost"])}</dd></div>' for c in h['cinjenice']))
        for s in st.get('sekcije', []):
            sek = view.find('section', id=s['id'])
            if sek is None:
                UPOZORENJA.append(f'index.html: nema sekcije #{s["id"]} ({pid})')
                continue
            if s.get('u_meniju'): sek['data-nav'] = s['u_meniju']
            glava = sek.find(class_=['sec-head', 'pg-head']) or sek
            kp = glava.find('p', class_='kicker')
            tekst_u(kp, s.get('kicker'), f' #{s["id"]}')
            h2 = sek.find('h2')
            if h2 and s.get('naslov'): zameni_sadrzaj(h2, oznake(s['naslov']))
            lp = glava.find('p', class_='lead')
            tekst_u(lp, s.get('uvod'), f' #{s["id"]}')
            go = glava.find('a', class_='go')
            if go and s.get('link_tekst'):
                tekst_u(go, s['link_tekst'], f' #{s["id"]}')
                if s.get('link'): go['href'] = s['link']


def logo_html(x: dict) -> str:
    """Logo u traci „U saradnji sa“: visina iz CMS-a, širina iz viewBox-a SVG-a (bez razvlačenja)."""
    if not x.get('logo'):
        return ''
    vis = int(x.get('visina') or 44)
    sir = vis
    f = KOREN / 'sajt' / x['logo'].lstrip('/')
    if f.suffix == '.svg' and f.exists():
        m = re.search(r'viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)', f.read_text(encoding='utf-8'))
        if m: sir = round(vis * float(m.group(1)) / float(m.group(2)))
    elif not f.exists():
        UPOZORENJA.append(f'stranice/pocetna.json: logo {x["logo"]} ne postoji')
    return (f'<span class="partners__logo"><img src="{e(x["logo"])}" width="{sir}" height="{vis}" alt="" '
            f'loading="lazy" decoding="async"></span>')


@deo('O kongresu')
def o_kongresu(soup, S):
    p = S['stranice']['pocetna']
    zameni_sadrzaj(soup.select_one('#dobrodoslica .mission'), oznake(p['misija'], 'b', ''))
    zameni_sadrzaj(soup.select_one('#dobrodoslica .partners__list'),
                   ''.join(f'<li>{logo_html(x)}<b>{e(x["naziv"])}</b><span>{e(x.get("uloga"))}</span></li>' for x in p.get('u_saradnji_sa', [])))
    r = p['rec_dobrodoslice']
    soup.select_one('.welcome__quote').string = f'„{r["citat"]}“'
    kol = soup.select_one('.welcome__sig').parent
    for stari in kol.find_all('p', recursive=False):
        stari.decompose()
    sig = kol.select_one('.welcome__sig')
    for i, pas in enumerate(r.get('pasusi', [])):
        nov = BeautifulSoup(f'<p class="{"lead u-measure" if i == 0 else "muted u-mt-1 u-measure"}">{e(pas)}</p>', 'html.parser').p
        sig.insert_before(nov)
    inicijali = ''.join(w[0] for w in r['ime'].split()[-2:]).upper()
    lik = (f'<img class="avatar avatar--photo" src="{e(r["fotografija"])}" width="112" height="112" alt="" loading="lazy" decoding="async">'
           if r.get('fotografija') else f'<span class="avatar" aria-hidden="true">{e(inicijali)}</span>')
    zameni_sadrzaj(sig, f'{lik}<p><b class="u-strong">{e(r["ime"])}</b><br><span class="helper">{e(r.get("uloga"))}</span></p>')


@deo('ishodi i brojke')
def ishodi_brojke(soup, S):
    p = S['stranice']['pocetna']
    zameni_sadrzaj(soup.select_one('#ishodi ol.outcomes'), ''.join(
        f'<li data-rv data-d="{i % 3}"><h3 class="h3">{e(x["naslov"])}</h3><p>{e(x.get("tekst"))}</p></li>' for i, x in enumerate(p.get('ishodi', []))))
    def broj(b):
        n = re.sub(r'\D', '', b)
        return f' data-n="{n}"' if n and n == b else ''
    zameni_sadrzaj(soup.select_one('#stats'), ''.join(
        f'<div><b class="figure"{broj(x["broj"])}>{e(x["broj"])}</b><span>{e(x.get("opis"))}</span></div>' for x in p.get('brojke', [])))


@deo('kotizacija na početnoj')
def kotizacija(soup, S):
    kt = S['kotizacije']
    rana = datum(kt['rana_do'])
    posle = f'posle {dan_mesec(rana, "gen")}'
    mreza = soup.select_one('#cene .grid')
    ikone = [u['href'].lstrip('#') for u in mreza.select('.fee__ico use')] or ['a-steth']
    kartice = []
    for i, c in enumerate(x for x in kt['kategorije'] if x.get('na_pocetnoj')):
        lice = f'Na licu mesta {eur(c["na_licu_mesta"])}' if c.get('na_licu_mesta') else c.get('napomena_na_pocetnoj', '')
        if c.get('potvrda_ustanove') and c.get('na_licu_mesta'): lice += ', uz potvrdu ustanove'
        stavke = ''.join(
            f'<li class="is-off">{IKONA.format("dash")}{e(s)}</li>' if 'doplata' in s.lower() else f'<li>{IKONA.format("check")}{e(s)}</li>'
            for s in c.get('ukljuceno', []))
        kartice.append(
            f'<div class="cds--tile fee{" fee--featured" if i == 0 else ""}" data-rv data-d="{i}">'
            f'<div class="fee__art fee__art--{i + 1:02d}" aria-hidden="true"><span class="fee__no">{i + 1:02d}</span>'
            f'<svg class="fee__ico" width="56" height="56"><use href="#{ikone[i % len(ikone)]}"/></svg></div><div class="fee__b"><h3 class="h3">{e(c.get("naziv_na_pocetnoj") or c["naziv"])}</h3>'
            f'<p class="helper">{e(c.get("opis_na_pocetnoj") or c.get("opis"))}</p>\n<p class="fee__price"><b class="figure nowrap">{eur(c["rana"])}</b>'
            + (f'<span class="helper nowrap">{posle} {eur(c["redovna"])}</span>' if c.get('redovna') else '') + '</p>'
            + (f'<p class="helper">{e(lice)}</p>' if lice else '')
            + f'\n<ul class="fee__list">{stavke}</ul>\n<a class="cds--btn cds--btn--{"primary" if i == 0 else "tertiary"}" href="#reg-forma" data-cat="{e(c["id"])}">Registruj se'
            '<svg class="ico cds--btn__icon" width="16" height="16"><use href="#i-arrow"/></svg></a></div></div>')
    zameni_sadrzaj(mreza, '\n'.join(kartice))
    oznaka = soup.select_one('#cene .sec-head .cds--tag__label')
    if oznaka: oznaka.string = f'Rana prijava do {pun_datum(rana, "gen")}'
    for p in soup.select('#cene > .wrap > p.helper'):
        p.string = kt.get('napomena', '')
    # tabela paketa: cene u zaglavlju i napomena
    po_id = {c['id']: c for c in kt['kategorije']}
    for th, cid in zip(soup.select('#ukljuceno thead th')[1:], ('pak', 'ors', 'orsp')):
        b = th.find('b')
        if b and cid in po_id: b.string = eur(po_id[cid]['rana'])
    nap = soup.select_one('#ukljuceno > p.helper')
    if nap:
        pak, orsp = po_id.get('pak', {}), po_id.get('orsp', {})
        nap.string = (f'{kt.get("napomena_paketi", "")} Doplata za jednokrevetnu sobu {eur(pak.get("doplata_jednokrevetna"))}, '
                      f'u ORS paketu {eur(orsp.get("doplata_jednokrevetna"))}. Cene paketa uključuju PDV.')


@deo('kontakti u pitanjima')
def kontakti(soup, S):
    blok = soup.select_one('#faq .faq > div')
    for p in blok.find_all('p', recursive=False):
        if p.find('b'):
            p.decompose()
    for x in S['kongres'].get('kontakti', []):
        blok.append(BeautifulSoup(f'<p class="u-mt-1"><b class="u-strong">{e(x["tema"])}</b><br>'
                                  f'<a href="mailto:{e(x["email"])}">{e(x["email"])}</a></p>', 'html.parser').p)


@deo('pokrovitelji i sponzori')
def sponzori(soup, S):
    sp = S['sponzori']
    def logo_ili_ime(x):
        ime = e(x['naziv'])
        if x.get('logo'):
            ime = f'<img src="{e(x["logo"])}" alt="{ime}" loading="lazy" decoding="async">'
        return f'<li><a href="{e(x["url"])}" rel="noopener" target="_blank">{ime}</a></li>' if x.get('url') else f'<li>{ime}</li>'
    rangovi = [('', 'Pod pokroviteljstvom', [p for p in sp.get('pokrovitelji', []) if p.get('uloga') == 'Pokrovitelj'])]
    for rang, naslov, klasa in (('generalni', 'Generalni sponzor', 'is-general'), ('zlatni', 'Zlatni sponzori', 'is-gold'),
                                ('srebrni', 'Srebrni sponzori', ''), ('bronzani', 'Bronzani sponzori', ''), ('izlagac', 'Izlagači', 'is-small')):
        rangovi.append((klasa, naslov, [s for s in sp.get('sponzori', []) if s['rang'] == rang]))
    zameni_sadrzaj(soup.select_one('#sponzori .ranks'), '\n'.join(
        f'<div{f" class={chr(34)}{k}{chr(34)}" if k else ""}><p class="eyebrow">{n}</p><ul>{"".join(logo_ili_ime(x) for x in l)}</ul></div>'
        for k, n, l in rangovi if l))
    nap = soup.select_one('#sponzori .ranks + p.helper')
    if nap:
        if sp.get('napomena'): nap.string = sp['napomena']
        else: nap.decompose()


RENDERI = [u_head, heroj_pocetne, rokovi, naslovi, o_kongresu, ishodi_brojke, kotizacija, kontakti, sponzori]


# ---------------------------------------------------------------- glavni tok

def ucitaj_sve() -> dict:
    S = {ime: ucitaj(f'{ime}.json') for ime in ('kongres', 'rokovi', 'kotizacije', 'program', 'faq', 'smestaj', 'arhiva', 'sponzori', 'odbori')}
    S['stranice'] = {f.stem: ucitaj(f'stranice/{f.name}') for f in sorted((SADRZAJ / 'stranice').glob('*.json'))}
    S['vesti'] = ucitaj_vesti()
    return S


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--provera', action='store_true', help='samo provera sadržaja')
    ap.add_argument('--samo-priprema', action='store_true', help='bez poruke na kraju (za testove)')
    a = ap.parse_args()

    S = ucitaj_sve()
    if not GRESKE:
        proveri(S)
    if GRESKE:
        print('GREŠKE u sadržaju (sajt se ne objavljuje):', *GRESKE, sep='\n  - ', file=sys.stderr)
        return 1
    if a.provera:
        print('Sadržaj je ispravan.', *(f'Upozorenje: {u}' for u in UPOZORENJA), sep='\n')
        return 0

    # 1. priprema: sajt/ + generisani data.js i podaci.js + tekstovi iz CMS-a u index.html
    if PRIPREMA.exists():
        shutil.rmtree(PRIPREMA)
    shutil.copytree(IZVOR, PRIPREMA, ignore=shutil.ignore_patterns('.DS_Store', '*.map'))
    (PRIPREMA / 'js' / 'data.js').write_text(data_js(S), encoding='utf8')
    (PRIPREMA / 'js' / 'podaci.js').write_text(podaci_js(S), encoding='utf8')
    ind = PRIPREMA / 'index.html'
    soup = BeautifulSoup(ind.read_text(encoding='utf8'), 'html.parser')
    for r in RENDERI:
        r(soup, S)
    ind.write_text(soup.decode(formatter='minimal'), encoding='utf8')

    # 2. objava: seo.py pravi dist/ (stranica po folderu, SEO, JSON-LD, CSS u jednom fajlu, _headers, robots…)
    nacrt = os.environ.get('NACRT') == '1'
    podaci_seo = za_seo(S, nacrt)
    (PRIPREMA / 'objava').mkdir(exist_ok=True)
    shutil.copy2(KOREN / 'objava' / '404.html', PRIPREMA / 'objava' / '404.html')
    seo.KOREN, seo.DIST = str(PRIPREMA), str(DIST)
    seo.ucitaj = lambda *_: podaci_seo
    seo.napravi_dist()
    if a.samo_priprema:
        return 0

    for u in UPOZORENJA:
        print('Upozorenje:', u)
    print(f'Sajt je napravljen u {DIST.relative_to(KOREN)}/ ({sum(1 for _ in DIST.rglob("*") if _.is_file())} fajlova).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
