#!/usr/bin/env python3
"""SEO i bezbednost za sajt UReS/ORS 2027.

Jedan izvor podataka (podaci/*.json, isti oblik kao sadrzaj/*.json u Pages CMS-u) pravi:
  - <head> svake stranice: naslov, opis, canonical, hreflang, Open Graph, Twitter kartica, JSON-LD;
  - robots.txt, sitemap.xml, llms.txt, .well-known/security.txt;
  - _headers za Cloudflare (CSP i ostala bezbednosna zaglavlja, keš);
  - dist/: gotov sajt za objavu (po jedna index.html za svaku stranicu, CSS u jednom fajlu).

Upotreba (iz foldera prototipa):
  python3 alati/seo.py upisi    # osveži SEO blok u index.html (za prototip/artifact)
  python3 alati/seo.py dist     # napravi dist/ za Cloudflare (objava/wrangler.jsonc)

Build sajta u Pages CMS repou može da uveze ovaj modul i pozove iste funkcije
(head_blok, robots_txt, sitemap_xml, headers, ...) sa podacima iz sadrzaj/.
Samo standardna biblioteka Pythona, bez dodatnih paketa.
"""
import datetime
import hashlib
import html
import json
import os
import re
import shutil
import sys

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # folder prototipa
DIST = os.path.join(KOREN, "dist")

# Šta ide u dist/ (sve ostalo, npr. alati/, podaci/, stare verzije, ostaje van sajta)
ZA_OBJAVU = ["index.html", "manifest.webmanifest", "sw.js", "js", "fonts", "img"]

# Botovi koji skupljaju tekst za treniranje modela (ne pretraga); isto kao na ORS sajtu
AI_TRENING = ["GPTBot", "Google-Extended", "CCBot", "anthropic-ai", "ClaudeBot", "Bytespider",
              "Applebot-Extended", "meta-externalagent", "Diffbot", "cohere-ai", "Omgilibot", "Timpibot"]


# ------------------------------------------------------------------ podaci
def ucitaj(folder=os.path.join(KOREN, "podaci")):
    """Vraća (kongres, kotizacije, stranice) iz JSON fajlova."""
    def j(ime):
        with open(os.path.join(folder, ime), encoding="utf-8") as f:
            return json.load(f)
    return j("kongres.json"), j("kotizacije.json"), j("stranice.json")["stranice"]


def apsolutno(k, putanja):
    """Puna adresa od putanje ("/program/" → https://…/program/)."""
    return k["url_sajta"].rstrip("/") + putanja


def e(t):
    """HTML escape za sadržaj atributa i teksta."""
    return html.escape(str(t), quote=True)


# ------------------------------------------------------------------ JSON-LD
def jsonld_dogadjaj(k, kot, en=False):
    """schema.org Event za kongres (Google: rezultati za događaje)."""
    m = k["mesto"]
    adresa = {"@type": "PostalAddress", "addressLocality": m["grad"],
              "postalCode": m["postanski_broj"], "addressCountry": m["drzava"]}
    if m.get("adresa"):
        adresa["streetAddress"] = m["adresa"]
    ponude = []
    for c in kot["kategorije"]:
        cena = c["cene"].get("rana")
        if cena is None:
            continue
        ponude.append({"@type": "Offer", "name": c["naziv_en"] if en else c["naziv"], "price": cena,
                       "priceCurrency": kot["valuta"], "validThrough": kot["rok_rane"],
                       "availability": "https://schema.org/InStock", "url": k["registracija_url"]})
    return {
        "@type": "Event",
        "@id": apsolutno(k, "/#kongres"),
        "name": "%s: %s" % (k["naziv_kratko"], "Serbian Congress of Rheumatology" if en else k["naziv"]),
        "description": k["opis_en"] if en else k["opis"],
        "startDate": k["pocetak"], "endDate": k["kraj"],
        "eventStatus": "https://schema.org/EventScheduled",
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
        "inLanguage": ["sr-Latn", "en"],
        "location": {"@type": "Place", "name": "%s, %s" % (m["naziv"], m["grad"]), "address": adresa,
                     "geo": {"@type": "GeoCoordinates", "latitude": m["geo"]["lat"], "longitude": m["geo"]["lon"]}},
        "image": [apsolutno(k, k["og_slika"])],
        "organizer": [{"@type": "Organization", "name": o["naziv"], "url": o["url"]} for o in k["organizatori"]],
        "offers": ponude,
        "url": apsolutno(k, "/en/" if en else "/"),
    }


def jsonld(k, kot, st):
    """Graf za jednu stranicu: WebSite + Event na početnoj i engleskoj, BreadcrumbList na podstranicama."""
    graf = []
    if st["id"] in ("pocetna", "en"):
        graf.append({"@type": "WebSite", "@id": apsolutno(k, "/#sajt"), "name": k["naziv_kratko"],
                     "url": apsolutno(k, "/"), "inLanguage": ["sr-Latn", "en"],
                     "publisher": {"@type": "Organization", "name": k["organizatori"][0]["naziv"],
                                   "url": k["organizatori"][0]["url"]}})
        graf.append(jsonld_dogadjaj(k, kot, en=st["id"] == "en"))
    else:
        graf.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": k["naziv_kratko"], "item": apsolutno(k, "/")},
            {"@type": "ListItem", "position": 2, "name": st["seo_naslov"].split(" · ")[0],
             "item": apsolutno(k, st["putanja"])}]})
    # </ u JSON-u bi zatvorio <script>; escape ga
    return json.dumps({"@context": "https://schema.org", "@graph": graf}, ensure_ascii=False,
                      separators=(",", ":")).replace("</", "<\\/")


# ------------------------------------------------------------------ <head>
def head_blok(k, kot, st, sve):
    """SEO deo <head>-a za stranicu st. Ide između <!-- SEO:pocetak --> i <!-- SEO:kraj -->."""
    url = apsolutno(k, st["putanja"])
    slika = apsolutno(k, st.get("og_slika") or k["og_slika"])
    en = st["jezik"] == "en"
    r = ['<title>%s</title>' % e(st["seo_naslov"]),
         '<meta name="description" content="%s">' % e(st["seo_opis"]),
         # probna adresa: pretraživači ne pamte ništa dok se ne uključi indeksiranje (kongres.json)
         '<meta name="robots" content="%s">' % ("index, follow, max-image-preview:large" if k["indeksiranje"] else "noindex, nofollow"),
         '<link rel="canonical" href="%s">' % e(url)]
    if st["id"] in ("pocetna", "en"):   # samo ove dve imaju jezičke parnjake
        r += ['<link rel="alternate" hreflang="sr-Latn" href="%s">' % e(apsolutno(k, "/")),
              '<link rel="alternate" hreflang="en" href="%s">' % e(apsolutno(k, "/en/")),
              '<link rel="alternate" hreflang="x-default" href="%s">' % e(apsolutno(k, "/"))]
    r += ['<meta property="og:type" content="website">',
          '<meta property="og:site_name" content="%s">' % e(k["naziv_kratko"]),
          '<meta property="og:locale" content="%s">' % ("en_GB" if en else "sr_RS"),
          '<meta property="og:locale:alternate" content="%s">' % ("sr_RS" if en else "en_GB"),
          '<meta property="og:title" content="%s">' % e(st["seo_naslov"]),
          '<meta property="og:description" content="%s">' % e(st["seo_opis"]),
          '<meta property="og:url" content="%s">' % e(url),
          '<meta property="og:image" content="%s">' % e(slika),
          '<meta property="og:image:width" content="1200">',
          '<meta property="og:image:height" content="630">',
          '<meta property="og:image:alt" content="%s">' % e("%s, %s" % (k["naziv_kratko"], k["mesto"]["grad"])),
          '<meta name="twitter:card" content="summary_large_image">',
          '<meta name="twitter:title" content="%s">' % e(st["seo_naslov"]),
          '<meta name="twitter:description" content="%s">' % e(st["seo_opis"]),
          '<meta name="twitter:image" content="%s">' % e(slika),
          # JSON-LD i podaci za js/shell.js su "data block" skripte: ne izvršavaju se, pa ih CSP ne blokira
          '<script type="application/ld+json">%s</script>' % jsonld(k, kot, st),
          '<script type="application/json" id="seo-stranice">%s</script>' % stranice_json(k, sve)]
    return "\n".join(r)


def stranice_json(k, sve):
    """Naslov, opis i adresa svake stranice; shell.js ih menja u <head>-u pri promeni stranice."""
    return json.dumps({s["id"]: {"t": s["seo_naslov"], "o": s["seo_opis"], "u": apsolutno(k, s["putanja"]),
                                 "l": s["jezik"]} for s in sve},
                      ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def zameni_blok(tekst, ime, novo):
    """Zameni sadržaj između <!-- IME:pocetak --> i <!-- IME:kraj -->."""
    obrazac = re.compile(r"(<!-- %s:pocetak -->\n).*?(<!-- %s:kraj -->)" % (ime, ime), re.S)
    if not obrazac.search(tekst):
        sys.exit("U index.html nema bloka %s" % ime)
    return obrazac.sub(lambda m: m.group(1) + novo + "\n" + m.group(2), tekst)


# ------------------------------------------------------------------ fajlovi za server
def robots_txt(k):
    r = ["# Pretraživači su dobrodošli; botovi za treniranje AI modela nisu (kao na sajtu ORS-a)."]
    for b in AI_TRENING:
        r += ["User-agent: %s" % b, "Disallow: /", ""]
    r += ["User-agent: *", "Allow: /",
          # Content Signals (contentsignals.org): pretraga i odgovori AI asistenata da, treniranje ne
          "Content-Signal: search=yes, ai-input=yes, ai-train=no", "",
          "Sitemap: %s" % apsolutno(k, "/sitemap.xml"), ""]
    return "\n".join(r)


def sitemap_xml(k, sve):
    r = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for s in sve:
        r.append("  <url><loc>%s</loc>" % e(apsolutno(k, s["putanja"])))
        if s["id"] in ("pocetna", "en"):
            for hl, p in (("sr-Latn", "/"), ("en", "/en/"), ("x-default", "/")):
                r.append('    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (hl, e(apsolutno(k, p))))
        r.append("  </url>")
    r.append("</urlset>")
    return "\n".join(r) + "\n"


def llms_txt(k, sve):
    """llms.txt (llmstxt.org): kratak vodič za AI asistente kroz sajt."""
    r = ["# %s" % k["naziv_kratko"], "", "> %s" % k["opis"], "",
         "Datum: 13–16. oktobar 2027. Mesto: %s, %s." % (k["mesto"]["naziv"], k["mesto"]["grad"]),
         "Registracija i smeštaj: %s (%s)." % (k["tehnicki_organizator"]["naziv"], k["tehnicki_organizator"]["email"]),
         "", "## Stranice", ""]
    for s in sve:
        r.append("- [%s](%s): %s" % (s["seo_naslov"].split(" · ")[0], apsolutno(k, s["putanja"]), s["seo_opis"]))
    return "\n".join(r) + "\n"


def security_txt(k):
    """RFC 9116: kome se prijavljuje bezbednosni propust. Ističe za godinu dana (build ga obnavlja)."""
    istek = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=365)).strftime("%Y-%m-%dT00:00:00Z")
    return "Contact: %s\nExpires: %s\nPreferred-Languages: sr, en\nCanonical: %s\n" % (
        k["bezbednost_kontakt"], istek, apsolutno(k, "/.well-known/security.txt"))


def csp():
    """Content-Security-Policy. Sve je sa istog domena: fontovi su lokalni, nema CDN-a ni analitike,
    nema inline skripti (tema je u js/tema.js), ni style="" atributa (css/utils.css).
    Ako se doda spoljni servis (analitika, Turnstile, mapa), dodati njegovu adresu po imenu, bez džokera."""
    return "; ".join([
        "default-src 'self'",
        "script-src 'self'",
        "script-src-attr 'none'",          # zabranjeni onclick="" i slični atributi
        "style-src 'self'",                # zabranjeni <style> i style="" (JS sme preko el.style)
        "img-src 'self' data: blob:",      # data: za SVG zrno u heru (css/pocetna.css)
        "font-src 'self'",
        "connect-src 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",               # sw.js (rad bez interneta)
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self' mailto:",
        "frame-ancestors 'none'",          # sajt se ne može ugraditi u tuđi <iframe> (clickjacking)
        "upgrade-insecure-requests",
    ])


ZAGLAVLJA = [
    ("Strict-Transport-Security", "max-age=31536000; includeSubDomains"),
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "strict-origin-when-cross-origin"),
    ("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()"),
    ("X-Frame-Options", "DENY"),
    ("Cross-Origin-Opener-Policy", "same-origin"),
    ("Cross-Origin-Resource-Policy", "same-origin"),
    ("X-Permitted-Cross-Domain-Policies", "none"),
]


def headers(k):
    """_headers za Cloudflare Workers/Pages (statički fajlovi)."""
    z = ZAGLAVLJA + [("Content-Security-Policy", csp())]
    if not k["indeksiranje"]:
        z.append(("X-Robots-Tag", "noindex"))   # i PDF-ovi, slike: probna adresa se ne indeksira
    godina = "  Cache-Control: public, max-age=31536000, immutable\n"
    r = "/*\n" + "".join("  %s: %s\n" % kv for kv in z)
    # CSS ima heš u imenu, JS ?v=heš u adresi, fontovi se ne menjaju
    r += "\n/css/*\n" + godina + "/fonts/*\n" + godina + "/js/*\n" + godina
    r += "/img/*\n  Cache-Control: public, max-age=604800\n"
    r += "/sw.js\n  Cache-Control: no-cache\n"
    r += "/.well-known/security.txt\n  Content-Type: text/plain; charset=utf-8\n"
    return r


# ------------------------------------------------------------------ build
def kratki_hes(b):
    return hashlib.sha256(b).hexdigest()[:10]


def css_paket(izvor_html):
    """Spoji CSS module iz bloka CSS u jedan fajl (manje zahteva koji blokiraju prikaz)."""
    blok = re.search(r"<!-- CSS:pocetak -->\n(.*?)<!-- CSS:kraj -->", izvor_html, re.S).group(1)
    delovi = []
    for href in re.findall(r'href="(css/[^"]+)"', blok):
        with open(os.path.join(KOREN, href), encoding="utf-8") as f:
            s = f.read()
        s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)                     # komentari ostaju u izvoru
        s = "\n".join(l.strip() for l in s.splitlines() if l.strip())
        delovi.append(s.replace('@charset "UTF-8";', ""))
    return '@charset "UTF-8";\n' + "\n".join(delovi) + "\n"


def napravi_dist():
    k, kot, sve = ucitaj()
    with open(os.path.join(KOREN, "index.html"), encoding="utf-8") as f:
        izvor = f.read()
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(os.path.join(DIST, "css"))
    for ime in ZA_OBJAVU:
        a, b = os.path.join(KOREN, ime), os.path.join(DIST, ime)
        (shutil.copytree if os.path.isdir(a) else shutil.copy2)(a, b)

    # CSS u jednom fajlu sa hešom u imenu
    css = css_paket(izvor).encode("utf-8")
    css_ime = "css/sajt.%s.css" % kratki_hes(css)
    with open(os.path.join(DIST, css_ime), "wb") as f:
        f.write(css)
    html_osnova = zameni_blok(izvor, "CSS", '<link rel="stylesheet" href="/%s">' % css_ime)

    # JS: ista imena, ?v=heš sadržaja (keš godinu dana, nova verzija = nova adresa)
    verzije = {}
    for ime in sorted(os.listdir(os.path.join(KOREN, "js"))):
        with open(os.path.join(KOREN, "js", ime), "rb") as f:
            verzije[ime] = kratki_hes(f.read())
    html_osnova = re.sub(r'src="js/([^"]+)"', lambda m: 'src="/js/%s?v=%s"' % (m.group(1), verzije[m.group(1)]), html_osnova)
    # ostale relativne adrese postaju apsolutne, jer ista stranica stoji i na /program/, /en/…
    html_osnova = re.sub(r'(href|src)="(img|fonts|css)/', r'\1="/\2/', html_osnova)
    html_osnova = html_osnova.replace('href="manifest.webmanifest"', 'href="/manifest.webmanifest"')

    # po jedna index.html za svaku stranicu: isti sadržaj, svoj <head>, html[data-start] bira stranicu
    for st in sve:
        h = zameni_blok(html_osnova, "SEO", head_blok(k, kot, st, sve))
        h = h.replace("<html ", '<html data-start="%s" ' % st["id"], 1)
        if st["jezik"] == "en":
            h = h.replace('lang="sr-Latn"', 'lang="en"', 1)
        folder = os.path.join(DIST, st["putanja"].strip("/"))
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, "index.html"), "w", encoding="utf-8") as f:
            f.write(h)

    # service worker: spisak osnovnih fajlova i verzija keša iz stvarnog sadržaja
    osnovno = ["/", "/" + css_ime] + ["/js/%s?v=%s" % (i, v) for i, v in verzije.items() if i != "tema.js"] + \
              ["/js/tema.js?v=" + verzije.get("tema.js", ""), "/img/kongres-znak.svg"]
    with open(os.path.join(KOREN, "sw.js"), encoding="utf-8") as f:
        sw = f.read()
    sw = re.sub(r"const V='[^']*';", "const V='ures27-%s';" % kratki_hes("".join(osnovno).encode()), sw)
    sw = re.sub(r"const SHELL=\[[^\]]*\];", "const SHELL=%s;" % json.dumps(osnovno), sw)
    with open(os.path.join(DIST, "sw.js"), "w", encoding="utf-8") as f:
        f.write(sw)

    pisi = lambda putanja, tekst: (os.makedirs(os.path.dirname(os.path.join(DIST, putanja)), exist_ok=True),
                                   open(os.path.join(DIST, putanja), "w", encoding="utf-8").write(tekst))
    pisi("robots.txt", robots_txt(k))
    pisi("sitemap.xml", sitemap_xml(k, sve))
    pisi("llms.txt", llms_txt(k, sve))
    pisi(".well-known/security.txt", security_txt(k))
    pisi("_headers", headers(k))
    with open(os.path.join(KOREN, "objava", "404.html"), encoding="utf-8") as f:
        pisi("404.html", f.read().replace("{{CSS}}", "/" + css_ime))
    print("dist/: %d stranica, %s (%d KB), indeksiranje=%s" % (len(sve), css_ime, len(css) // 1024, k["indeksiranje"]))


def upisi_izvor():
    """SEO blok početne u index.html prototipa (ono što vidi i artifact)."""
    k, kot, sve = ucitaj()
    p = os.path.join(KOREN, "index.html")
    with open(p, encoding="utf-8") as f:
        t = f.read()
    t = zameni_blok(t, "SEO", head_blok(k, kot, sve[0], sve))
    with open(p, "w", encoding="utf-8") as f:
        f.write(t)
    print("index.html: SEO blok osvežen")


if __name__ == "__main__":
    {"upisi": upisi_izvor, "dist": napravi_dist}.get((sys.argv[1:] or ["?"])[0],
        lambda: sys.exit(__doc__))()
