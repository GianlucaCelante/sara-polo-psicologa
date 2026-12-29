/* Scorrendo si attraversano quattro soglie e si entra nello studio.
   Ogni parete e' un piano a distanza nota (in metri): avvicinandosi di c, un piano a distanza d
   appare ingrandito di d / (d - c). E' la prospettiva vera, senza bisogno del 3D in pagina. */
(function () {
  var sezione = document.querySelector('.soglia'), scena = sezione.querySelector('.scena'), mondo = sezione.querySelector('.mondo');
  var studio = mondo.querySelector('.studio'), pareti = [].slice.call(mondo.querySelectorAll('.parete'));
  var fuori = sezione.querySelector('.fuori'), dentro = sezione.querySelector('.dentro'), testata = sezione.querySelector('.testata');
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LARGO = { nome: '', aspetto: 1.6, campo: 1.5, corsa: 4.62 }, TEL = { nome: 'tel-', aspetto: 800 / 1730, campo: 1.9 / 0.74 / 3.4, corsa: 4.25 };
  var FONDO = 8.2, LARGHEZZA_STUDIO = 6.6, f = null, c = 0, meta = 0, giro = 0, ingrandimento = 1;

  function misura() {
    var w = scena.clientWidth, h = scena.clientHeight, nuovo = w / h < 0.85 ? TEL : LARGO;
    if (nuovo !== f) {
      f = nuovo;
      mondo.querySelectorAll('[data-n]').forEach(function (i) { i.src = 'img/' + f.nome + 'parete-' + i.dataset.n + '.webp'; });
    }
    var L = Math.max(w, h * f.aspetto);
    mondo.style.setProperty('--l', L + 'px'); mondo.style.setProperty('--h', L / f.aspetto + 'px');
    ingrandimento = FONDO / (FONDO - f.corsa);
    studio.style.width = LARGHEZZA_STUDIO * L / (f.campo * FONDO) * ingrandimento + 'px';
    leggi(); c = meta; applica();
  }
  function leggi() {
    var corsa = sezione.offsetHeight - scena.clientHeight, p = corsa > 0 ? Math.min(1, Math.max(0, -sezione.getBoundingClientRect().top / corsa)) : 0;
    p = Math.min(1, p / 0.86);                                   // l'ultimo tratto lascia il tempo di guardare
    meta = f.corsa * (1 - Math.pow(1 - p, 1.55));                // rallenta entrando
  }
  function applica() {
    studio.style.transform = 'translate(-50%,-50%) scale(' + (FONDO / (FONDO - c)) / ingrandimento + ')';
    pareti.forEach(function (el, i) {
      var d = +el.dataset.d, r = d - c;
      el.style.visibility = r < 0.24 ? 'hidden' : 'visible';
      if (r >= 0.24) el.style.transform = 'translate(-50%,-50%) scale(' + d / r + ')';
      var o = el.querySelector('.ombra'), davanti = pareti[i + 1];
      if (o && davanti) o.style.opacity = 0.78 * Math.min(1, Math.max(0, (davanti.dataset.d - c - 0.7) / 1.1));
    });
    var q = c / f.corsa;
    fuori.style.opacity = Math.max(0, 1 - q * 3.4); fuori.style.visibility = q > 0.3 ? 'hidden' : '';
    dentro.style.opacity = Math.max(0, (q - 0.93) / 0.06);
    testata.classList.toggle('chiara', q > 0.62);
  }
  function passo() {
    giro = 0; c += (meta - c) * 0.16;
    if (Math.abs(meta - c) < 0.002) c = meta;
    applica(); if (c !== meta) giro = requestAnimationFrame(passo);
  }
  misura(); addEventListener('resize', misura);
  if (!fermo) addEventListener('scroll', function () { leggi(); if (!giro) giro = requestAnimationFrame(passo); }, { passive: true });

  // La citazione puo' essere breve o lunga: la grandezza segue il numero di lettere
  var cit = document.querySelector('.citazione'), n = cit.querySelector('p').textContent.trim().length;
  cit.dataset.misura = n > 95 ? 'lunga' : n > 42 ? 'media' : 'breve';

  // Gli archi dei servizi si illuminano quando arrivano sullo schermo
  var servizi = document.querySelector('.servizi');
  if (!fermo) {
    servizi.classList.add('spenti');
    new IntersectionObserver(function (v, o) { if (v[0].isIntersecting) { servizi.classList.remove('spenti'); o.disconnect(); } }, { threshold: 0.18 }).observe(servizi);
  }
})();
