/* Scorrendo si attraversano quattro soglie e si entra nello studio.
   Ogni parete e' un piano a distanza nota (in metri): avvicinandosi di c, un piano a distanza d
   appare ingrandito di d / (d - c). E' la prospettiva vera, senza bisogno del 3D in pagina. */
(function () {
  var sezione = document.querySelector('.soglia'), scena = sezione.querySelector('.scena'), mondo = sezione.querySelector('.mondo');
  var studio = mondo.querySelector('.studio'), pareti = [].slice.call(mondo.querySelectorAll('.parete'));
  var fuori = sezione.querySelector('.fuori'), dentro = sezione.querySelector('.dentro'), testata = sezione.querySelector('.testata');
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // largo, alto: quanto margine ha in piu' l'immagine; arco: altezza dell'arco esterno rispetto alla larghezza L
  var LARGO = { nome: '', aspetto: 1.6, campo: 1.5, corsa: 4.62, largo: 1.4, alto: 1.1, arco: 0.487 }, TEL = { nome: 'tel-', aspetto: 800 / 1730, campo: 1.9 / 0.74 / 3.4, corsa: 4.25, largo: 1.6, alto: 1, arco: 0.967 };
  var FONDO = 8.2, LARGHEZZA_STUDIO = 6.6 * 1.4, f = null, c = 0, meta = 0, giro = 0, ingrandimento = 1, corsa = 4, giu = 0;
  var citazione = sezione.querySelector('.citazione'), invito = fuori.lastElementChild;

  // La citazione puo' essere breve o lunga: la grandezza segue il numero di lettere
  var cit = document.querySelector('.citazione'), n = cit.querySelector('p').textContent.trim().length;
  cit.dataset.misura = n > 95 ? 'lunga' : n > 42 ? 'media' : 'breve';

  function misura() {
    var w = scena.clientWidth, h = scena.clientHeight, nuovo = w / h < 0.85 ? TEL : LARGO;
    if (nuovo !== f) {
      f = nuovo;
      mondo.querySelectorAll('[data-n]').forEach(function (i) { i.src = 'img/' + f.nome + 'parete-' + i.dataset.n + '.webp'; });
    }
    // lo spazio libero per l'arco: tra la citazione e l'invito sul telefono, sotto il menu sugli schermi larghi
    var R = scena.getBoundingClientRect().top, su = f === TEL ? citazione.getBoundingClientRect().bottom - R + 14 : 62, fino = f === TEL ? invito.getBoundingClientRect().top - R - 14 : h - 22;
    var pieno = Math.max(w, h * f.aspetto), L = Math.min(pieno, Math.max(120, fino - su) / f.arco);
    giu = L < pieno || f === TEL ? (su + fino) / 2 - h / 2 : 0;
    corsa = Math.min(5.22, Math.max(f.corsa, 5.5 - 0.84 * Math.min(1.9 * L / (f.campo * w), 2.4 * L / (f.campo * h))));   // fin dove andare perche' l'ultima soglia esca di scena
    mondo.style.setProperty('--l', L * f.largo + 'px'); mondo.style.setProperty('--h', L / f.aspetto * f.alto + 'px');
    ingrandimento = FONDO / (FONDO - corsa);
    studio.style.width = LARGHEZZA_STUDIO * L / (f.campo * FONDO) * ingrandimento + 'px';
    leggi(); c = meta; applica();
  }
  function leggi() {
    var tratto = sezione.offsetHeight - scena.clientHeight, p = tratto > 0 ? Math.min(1, Math.max(0, -sezione.getBoundingClientRect().top / tratto)) : 0;
    p = Math.min(1, p / 0.86);                                   // l'ultimo tratto lascia il tempo di guardare
    meta = corsa * (1 - Math.pow(1 - p, 1.55));                // rallenta entrando
  }
  function applica() {
    var y = 'translate(-50%,calc(-50% + ' + giu * (1 - c / corsa) + 'px)) scale(';
    studio.style.transform = y + (FONDO / (FONDO - c)) / ingrandimento + ')';
    pareti.forEach(function (el, i) {
      var d = +el.dataset.d, r = d - c;
      el.style.visibility = r < 0.24 ? 'hidden' : 'visible';
      if (r >= 0.24) el.style.transform = y + d / r + ')';
      var o = el.querySelector('.ombra'), davanti = pareti[i + 1];
      if (o && davanti) o.style.opacity = 0.78 * Math.min(1, Math.max(0, (davanti.dataset.d - c - 0.7) / 1.1));
    });
    var q = c / corsa;
    fuori.style.opacity = Math.max(0, 1 - q * 3.4); fuori.style.visibility = q > 0.3 ? 'hidden' : '';
    dentro.style.opacity = Math.max(0, (q - 0.93) / 0.06);
    testata.classList.toggle('chiara', q > 0.62);
  }
  function passo() {
    giro = 0; c += (meta - c) * 0.16;
    if (Math.abs(meta - c) < 0.002) c = meta;
    applica(); if (c !== meta) giro = requestAnimationFrame(passo);
  }
  misura(); addEventListener('resize', misura); if (document.fonts) document.fonts.ready.then(misura);
  if (!fermo) addEventListener('scroll', function () { leggi(); if (!giro) giro = requestAnimationFrame(passo); }, { passive: true });

  // Gli archi dei servizi si illuminano quando arrivano sullo schermo
  var servizi = document.querySelector('.servizi');
  if (!fermo) {
    servizi.classList.add('spenti');
    new IntersectionObserver(function (v, o) { if (v[0].isIntersecting) { servizi.classList.remove('spenti'); o.disconnect(); } }, { threshold: 0.18 }).observe(servizi);
  }
})();
