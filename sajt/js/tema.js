/* TEMA (svetla / tamna)
   Učitava se u <head>, pre CSS-a i bez defer, da stranica ne trepne u pogrešnoj temi.
   Carbon tema prati html[data-theme="dark|light"], a bez njega podešavanje sistema.
   Nekad je bio inline <script>; sada je fajl, da CSP može da zabrani inline skripte. */
{
  const r = document.documentElement, m = matchMedia('(prefers-color-scheme: dark)');
  const ap = () => {
    const t = r.dataset.theme, d = t ? t === 'dark' : m.matches;
    r.classList.toggle('cds--g100', d);
    r.classList.toggle('cds--white', !d);
  };
  ap();
  m.addEventListener('change', ap);
  new MutationObserver(ap).observe(r, {attributes: true, attributeFilter: ['data-theme']});
}
