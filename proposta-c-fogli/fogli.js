/* Scorrendo: la carta si apre strato dopo strato, il foglio chiaro riempie lo schermo,
   poi gli altri fogli gli scivolano sopra. Le linguette restano sempre a portata di mano. */
(function () {
  // La citazione puo' essere breve o lunga: la grandezza segue il numero di lettere
  var cit = document.querySelector('.citazione'), n = cit.querySelector('p').textContent.trim().length;
  cit.dataset.misura = n > 95 ? 'lunga' : n > 42 ? 'media' : 'breve';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {                 // animazioni ridotte: sezioni una sotto l'altra
    [['inizio', '.copertina'], ['percorso', '.uno'], ['chi-sono', '.due'], ['contatti', '.tre']].forEach(function (c) { document.getElementById(c[0]).removeAttribute('id'); document.querySelector(c[1]).id = c[0]; });
    return;
  }

  var radice = document.documentElement, corsa = document.querySelector('.corsa'), scena = corsa.querySelector('.scena');
  var copertina = scena.querySelector('.copertina'), strati = [].slice.call(scena.querySelectorAll('.strati img')), sopra = scena.querySelector('.sopra');
  var uno = scena.querySelector('.uno'), due = scena.querySelector('.due'), tre = scena.querySelector('.tre'), aree = [].slice.call(scena.querySelectorAll('.aree li')), frasi = [].slice.call(uno.querySelectorAll('.guida, .spiega'));
  var D = [uno, due, tre].map(function (f) { return f.querySelector('.dentro'); });
  var L, A, t, vert, u = 0, meta = 0, giro = 0, mx = 0, my = 0, px = 0, py = 0, nato = performance.now();
  radice.classList.add('vivo');

  function chiudi(x) { return Math.min(1, Math.max(0, x)); }
  function dolce(x) { x = chiudi(x); return x * x * (3 - 2 * x); }
  function esce(x) { x = chiudi(x); return 1 - Math.pow(1 - x, 4); }
  function misura() {
    vert = matchMedia('(max-width: 860px) and (max-aspect-ratio: 1/1)').matches; L = scena.clientWidth; A = scena.clientHeight; t = due.querySelector('.linguetta')[vert ? 'offsetHeight' : 'offsetWidth'];
    var w = vert ? L : L - 2 * t, h = vert ? A - 2 * t : A;
    scena.style.setProperty('--w', w + 'px'); scena.style.setProperty('--h', h + 'px'); scena.style.setProperty('--s', Math.max(w, h) * 1.05 + 'px');
    leggi(); u = meta; applica(1);
  }
  function leggi() { meta = Math.max(0, -corsa.getBoundingClientRect().top / A); }
  function sposta(el, v) { el.style.transform = vert ? 'translate3d(0,' + v + 'px,0)' : 'translate3d(' + v + 'px,0,0)'; }

  function applica(arrivo) {
    var q = u / 1.45, lato = vert ? A : L;
    // 1. la carta si apre: prima il foglio piu' in alto, per ultimo quello piu' vicino al centro
    copertina.style.visibility = q >= 1 ? 'hidden' : 'visible';
    if (q < 1) {
      strati.forEach(function (im, i) {
        var e = Math.pow(chiudi((q * 1.42 - (5 - i) * 0.075) / 1.04), 1.7), ingresso = 1 - 0.16 * (1 - esce((arrivo - (5 - i) * 0.07) / 0.62));
        var prof = (i + 1) * 2.2 * (1 - e);
        im.style.transform = 'translate(-50%,-50%) translate(' + px * prof + 'px,' + py * prof + 'px) scale(' + (1 + 4.1 * e) * ingresso + ')';
      });
      var o = 1 - chiudi(q * 3.6); sopra.style.opacity = o; sopra.style.visibility = o ? 'visible' : 'hidden';
    }
    // 2. il testo sotto non si vede finche' c'e' la copertina: compare scorrendo, prima le frasi e poi le aree una alla volta
    aree.forEach(function (li, i) { var e = dolce((u - 0.95 - i * 0.1) / 0.34); li.style.opacity = e; li.style.transform = 'translate3d(' + (1 - e) * -0.35 + 'em,0,0)'; });
    frasi.forEach(function (f, i) { f.style.opacity = dolce((u - 0.7 - i * 0.12) / 0.3); });
    // 3 e 4. i fogli scivolano sopra; quello che resta sotto arretra un poco
    var a = dolce((u - 2.25) / 0.9), b = dolce((u - 3.6) / 0.9);
    sposta(due, lato - 2 * t + (t - (lato - 2 * t)) * a); sposta(tre, lato - t + (2 * t - (lato - t)) * b);
    var poco = vert ? 0.02 : 0.035;
    sposta(D[0], -lato * poco * a); sposta(D[1], lato * 0.12 * (1 - a) - lato * poco * b); sposta(D[2], lato * 0.12 * (1 - b));
    // il contenuto coperto svanisce, cosi' sotto le linguette resta solo carta
    D[0].style.opacity = 1 - dolce((a - 0.3) / 0.5); D[1].style.opacity = dolce((a - 0.12) / 0.4) * (1 - dolce((b - 0.3) / 0.5)); D[2].style.opacity = dolce((b - 0.12) / 0.4);
    var qui = u < 0.95 ? 0 : a < 0.5 ? 1 : b < 0.5 ? 2 : 3;
    if (scena.dataset.qui !== String(qui)) scena.dataset.qui = qui;
  }
  function passo(ora) {
    var arrivo = (ora - nato) / 1700; giro = 0;
    u += (meta - u) * 0.17; px += (mx - px) * 0.07; py += (my - py) * 0.07;
    if (Math.abs(meta - u) < 0.0006) u = meta;
    applica(arrivo);
    if (u !== meta || arrivo < 1 || Math.abs(mx - px) + Math.abs(my - py) > 0.004) giro = requestAnimationFrame(passo);
  }
  function via() { if (!giro) giro = requestAnimationFrame(passo); }
  misura(); nato = performance.now(); via();
  addEventListener('resize', misura);
  addEventListener('scroll', function () { leggi(); via(); }, { passive: true });
  // col mouse i fogli della copertina si spostano appena, ognuno alla sua profondita'
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) { if (u > 1.2) return; mx = (e.clientX / L - 0.5) * -2; my = (e.clientY / A - 0.5) * -2; via(); });
  // un foglio che sporge si puo' toccare ovunque, non solo sulla scritta
  [[uno, 'percorso', 1], [due, 'chi-sono', 2], [tre, 'contatti', 3]].forEach(function (f) {
    f[0].addEventListener('click', function (e) { if (+scena.dataset.qui !== f[2] && !e.target.closest('a')) location.hash = '#' + f[1]; });
    // con la tastiera il foglio che contiene il fuoco viene in primo piano
    f[0].querySelector('.dentro').addEventListener('focusin', function (e) { if (+scena.dataset.qui !== f[2] && e.target.matches(':focus-visible')) document.getElementById(f[1]).scrollIntoView(); });
  });
})();
