// Tot el text és a l'HTML. Aquí només es mouen els comandaments.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seccions = $$('.emissora'), sint = $('#sintonia'), T = document.body.dataset;
  const pista = seccions.map(() => 0);
  const butxaca = matchMedia('(max-width:700px)'), nav = $('nav.frontal'), calaix = $('#calaix');
  let ara = 0;
  try { HW.sonido = localStorage.getItem('so') === '1'; } catch (e) { HW.sonido = false; }

  // Oberta com a fitxer, sense servidor, la carpeta no porta sola a la pàgina
  if (location.protocol === 'file:') $('#llengua').href = $('#llengua').getAttribute('href') + 'index.html';

  function soroll() {                       // la fressa curta entre emissores
    if (!HW.sonido || !HW.ac) return;
    const A = HW.ac, n = A.sampleRate * .22, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * .16;
    const s = A.createBufferSource(), f = A.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 1800; s.buffer = b; s.connect(f); f.connect(A.destination); s.start();
  }
  function pinta() {
    seccions.forEach((s, i) => { s.hidden = i !== ara; });
    const s = seccions[ara], ps = $$('.pista', s), n = pista[ara];
    ps.forEach((p, i) => { p.hidden = i !== n; });
    $$('[data-p]', s).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.p === n));
    const r = $('.roda input', s);
    if (r) { HW.pon(r, n); r.setAttribute('aria-valuetext', ps[n].dataset.nom); }
    $$('[data-e]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.e === ara));
    HW.pon(sint, ara); sint.setAttribute('aria-valuetext', s.dataset.nom);
    $('.dial').style.setProperty('--v', ara / (seccions.length - 1));
    $('#nom').textContent = s.dataset.nom; $('#que').textContent = ps.length > 1 && !ps[n].dataset.any ? ps[n].dataset.nom : '';
    $('#num').classList.toggle('any', !!ps[n].dataset.any);
    HW.ponSeg($('#num'), ps[n].dataset.any || (ara + 1) + '.' + (n + 1));
    $('#llengua').hash = s.id;
    $$('.dial li').forEach((l, i) => l.classList.toggle('aqui', i === ara));
    $('.oled', s).scrollTop = 0;
    const tira = $('.selector', s), b = n && $('[data-p="' + n + '"]', s);   // la tecla premuda, al mig de la tira
    tira.scrollLeft += b ? b.getBoundingClientRect().left - tira.getBoundingClientRect().left - (tira.clientWidth - b.offsetWidth) / 2 : -tira.scrollLeft;
  }
  function ves(e, p) {
    if (e !== ara) soroll();
    ara = e; if (p != null) pista[e] = p;
    pinta(); history.replaceState(null, '', '#' + seccions[e].id);
  }
  function deHash() {
    const i = seccions.findIndex((s) => '#' + s.id === location.hash);
    if (i >= 0) ara = i;
    pinta();
  }
  function sala(ev) {
    $('#tipus').setAttribute('aria-pressed', ev);
    $$('.sala').forEach((x) => { x.hidden = (x.dataset.t === 'ev') !== ev; });
    $$('#tipus + span > *').forEach((x, i) => x.classList.toggle('actiu', !!i === ev));
  }
  function so() {
    $('#so').setAttribute('aria-pressed', HW.sonido);
    $$('#so + span > *').forEach((x, i) => x.classList.toggle('actiu', !!i === HW.sonido));
  }

  // Ràdio de butxaca: calaix d'emissores i gestos amb el dit
  function obre(v) {
    nav.classList.toggle('obert', v); calaix.setAttribute('aria-expanded', v); calaix.setAttribute('aria-pressed', v);
  }
  function encaixa() {                      // al mòbil, la palanca del so viu dins del calaix
    const pal = $('#so').parentElement;
    if (butxaca.matches) $('#emissores').append(pal); else $('#llengua').parentElement.after(pal);
    obre(false);
  }
  function llisca(el, fi) {
    let x = null, y;
    el.addEventListener('pointerdown', (ev) => { x = butxaca.matches && ev.isPrimary && !ev.target.closest('input,textarea') ? ev.clientX : null; y = ev.clientY; });
    addEventListener('pointerup', (ev) => { if (x !== null) fi(ev.clientX - x, ev.clientY - y, ev); x = null; });
    addEventListener('pointercancel', () => { x = null; });
  }
  function sintonitza(e) {
    e = Math.max(0, Math.min(seccions.length - 1, e)); if (e !== ara) { HW.clic(1100); ves(e); }
  }
  const PAS = 1000 * .88 / (seccions.length - 1);   // distància entre emissores al dial del mòbil
  llisca($('.dial'), (dx, dy, ev) => {      // arrossega l'escala o toca el nom del costat
    const r = $('.dial').getBoundingClientRect();
    sintonitza(ara + (Math.abs(dx) > 25 ? -Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / PAS)) : Math.round((ev.clientX - r.left - r.width / 2) / PAS)));
  });
  $$('.m-pant').forEach((el) => llisca(el, (dx, dy) => {   // tema següent i, quan s'acaben, emissora següent
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const n = pista[ara] - Math.sign(dx);
    if (n >= 0 && n < $$('.pista', seccions[ara]).length) { HW.clic(1800); ves(ara, n); } else sintonitza(ara - Math.sign(dx));
  }));
  butxaca.addEventListener('change', encaixa);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && nav.classList.contains('obert')) { obre(false); calaix.focus(); } });

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button,a');
    if (b === calaix) obre(!nav.classList.contains('obert')); else if (!ev.target.closest('#emissores .pal')) obre(false);
    if (!b) return;
    if (b.id === 'so') { HW.sonido = !HW.sonido; try { localStorage.setItem('so', HW.sonido ? '1' : '0'); } catch (e) {} so(); }
    HW.clic(b.matches('.palanca') ? 700 : 1400);
    if (b.id === 'so') soroll();
    if (b.dataset.e) ves(+b.dataset.e);
    else if (b.dataset.p) ves(ara, +b.dataset.p);
    else if (b.dataset.ves) { ev.preventDefault(); ves(seccions.findIndex((s) => s.id === b.dataset.ves)); }
    else if (b.id === 'tipus') { sala(b.getAttribute('aria-pressed') !== 'true'); if (!pista[ara]) ves(ara, 1); }
    else if (b.matches('.vot')) {
      const g = $$('.vot', b.parentElement); g.forEach((v) => v.setAttribute('aria-pressed', v === b));
      const n = g.map((v) => +v.dataset.n + (v === b ? 1 : 0)), t = n.reduce((x, y) => x + y);
      g.forEach((v, i) => { v.style.setProperty('--v', n[i] / t); $('span', v).textContent = n[i]; });
    } else if (b.id === 'copia') navigator.clipboard.writeText(T.correu).then(() => { b.textContent = T.copiat; }, () => { b.textContent = T.correu; });
  });
  document.addEventListener('input', (ev) => {
    if (ev.target === sint) { HW.clic(1100); ves(+sint.value); }
    else if (ev.target.closest('.roda')) { HW.clic(1800); ves(ara, +ev.target.value); }
  });
  $('form').addEventListener('submit', (ev) => {
    ev.preventDefault(); const f = ev.target.elements;
    location.href = 'mailto:' + T.correu + '?subject=' + encodeURIComponent(f.tema.value + ' · ' + f.nom.value) + '&body=' + encodeURIComponent(f.text.value + '\n\n' + f.nom.value);
  });
  addEventListener('hashchange', deHash);
  sala(false); so(); encaixa(); deHash();
})();
