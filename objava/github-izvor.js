// Privremeni Worker sajta: služi gotov sajt iz grane „objava“ ovog (javnog) repoa na GitHubu.
//
// Zašto: dok GitHub Actions nema Cloudflare ključ (tajne CLOUDFLARE_API_TOKEN i CLOUDFLARE_ACCOUNT_ID),
// workflow „Objava sajta“ ne može sam da pošalje dist/ na Cloudflare. Umesto toga on gurne dist/
// u granu „objava“ (folder <verzija>/ + fajl VERZIJA), a ovaj Worker čita fajlove odatle.
// Kad se tajne dodaju i OBJAVA_UKLJUCENA=da, `wrangler deploy` zameni ovaj Worker pravim
// statičkim fajlovima (objava/wrangler.jsonc) i ovaj fajl više nije potreban.
//
// Kako radi:
//  - VERZIJA (commit sajta) čita se najviše jednom u minutu; izmena iz CMS-a stiže za par minuta.
//  - Fajlovi su na putanji <verzija>/..., koja se nikad ne menja, pa se čuvaju u kešu Cloudflare-a.
//  - Zaglavlja (CSP, HSTS, keš) primenjuju se iz _headers, isto kao kod statičkih fajlova.
//  - Adrese: /program → /program/, /x/index.html → /x/, nepostojeće → 404.html sa statusom 404.

const TIPOVI = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8",
  json: "application/json", webmanifest: "application/manifest+json",
  xml: "application/xml; charset=utf-8", txt: "text/plain; charset=utf-8",
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  webp: "image/webp", avif: "image/avif", ico: "image/x-icon", gif: "image/gif",
  woff2: "font/woff2", woff: "font/woff", pdf: "application/pdf", ics: "text/calendar; charset=utf-8",
};

const sirovo = (env, put) =>
  `https://raw.githubusercontent.com/${env.REPO}/${env.GRANA}/${put}`;

async function verzija(env) {
  const minut = Math.floor(Date.now() / 60000);
  const r = await fetch(sirovo(env, "VERZIJA") + "?m=" + minut, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) throw new Error("VERZIJA " + r.status);
  return (await r.text()).trim();
}

async function fajl(env, ver, put) {
  const r = await fetch(sirovo(env, `${ver}/${put}`), { cf: { cacheTtl: 31536000, cacheEverything: true } });
  return r.ok ? r : null;
}

// _headers: blok počinje putanjom (može sa *), ispod su uvučeni redovi „Ime: vrednost“.
function pravila(tekst) {
  const lista = [];
  let tek = null;
  for (const red of tekst.split("\n")) {
    if (!red.trim() || red.trim().startsWith("#")) continue;
    if (!/^\s/.test(red)) {
      const obrazac = red.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
      tek = { re: new RegExp("^" + obrazac + "$"), zaglavlja: [] };
      lista.push(tek);
    } else if (tek) {
      const i = red.indexOf(":");
      if (i > 0) tek.zaglavlja.push([red.slice(0, i).trim(), red.slice(i + 1).trim()]);
    }
  }
  return lista;
}

const kesPravila = new Map();
async function zaglavljaZa(env, ver, put) {
  if (!kesPravila.has(ver)) {
    const r = await fajl(env, ver, "_headers");
    kesPravila.set(ver, r ? pravila(await r.text()) : []);
  }
  const h = new Headers();
  for (const p of kesPravila.get(ver)) if (p.re.test(put)) for (const [k, v] of p.zaglavlja) h.set(k, v);
  return h;
}

function odgovor(telo, status, tip, zaglavlja, metoda) {
  const h = new Headers(zaglavlja);
  if (tip) h.set("Content-Type", tip);
  if (!h.has("Cache-Control")) h.set("Cache-Control", "public, max-age=0, must-revalidate");
  return new Response(metoda === "HEAD" ? null : telo, { status, headers: h });
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response("Metoda nije dozvoljena", { status: 405, headers: { Allow: "GET, HEAD" } });

    const url = new URL(request.url);
    let put = decodeURIComponent(url.pathname);
    if (put.includes("..")) return new Response("Neispravna putanja", { status: 400 });

    if (put.endsWith("/index.html")) return Response.redirect(url.origin + put.slice(0, -10) + url.search, 307);
    if (put.endsWith(".html") && put !== "/404.html") return Response.redirect(url.origin + put.slice(0, -5) + "/" + url.search, 307);

    let ver;
    try { ver = await verzija(env); }
    catch (e) { return new Response("Sajt se trenutno osvežava, pokušajte za minut.", { status: 503, headers: { "Retry-After": "60" } }); }

    let fajlPut = put.endsWith("/") ? put + "index.html" : put;
    let r = await fajl(env, ver, fajlPut.slice(1));

    // /program → /program/ ako postoji program/index.html
    if (!r && !put.endsWith("/") && !/\.[a-z0-9]+$/i.test(put)) {
      if (await fajl(env, ver, put.slice(1) + "/index.html")) return Response.redirect(url.origin + put + "/" + url.search, 307);
    }

    let status = 200;
    if (!r) { status = 404; fajlPut = "/404.html"; r = await fajl(env, ver, "404.html"); }
    if (!r) return new Response("Nije pronađeno", { status: 404 });

    const ext = (fajlPut.split(".").pop() || "").toLowerCase();
    const zaglavlja = await zaglavljaZa(env, ver, put);
    zaglavlja.set("X-Verzija-Sajta", ver.slice(0, 7));
    return odgovor(r.body, status, TIPOVI[ext] || "application/octet-stream", zaglavlja, request.method);
  },
};
