/* Due persone: rosa chi arriva, giallo chi ascolta.
   La scena resta fissata allo schermo e il disegno dipende solo dallo scorrimento: ogni posa
   si completa sempre, avanti e indietro, e l'ultima resta ferma prima che la pagina prosegua. */
(function () {
  var racconto = document.querySelector('.racconto'), scena = racconto.querySelector('.scena'), tela = scena.querySelector('canvas'), x = tela.getContext('2d');
  var testi = [].slice.call(scena.querySelectorAll('.passo'));
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROSA = '#f0c6bf', BURRO = '#f6e4b4', INCONTRO = '#e8b087', BOSCO = '#26443c';
  var LARGO = 760, ALTO = 600, MARGINE = 80, TERRA = 540;

  /* Le quattro pose. x: schiena; s: grandezza; h: quanto e' dritta; tx, ty: testa in avanti e in basso; a: presenza */
  var POSE = [
    { tu: { x: 62, s: 1.42, h: 1, tx: 0, ty: 0, a: 1 }, io: { x: 538, s: 1.42, h: 1, tx: 0, ty: 0, a: 1 }, dono: 0 },
    { tu: { x: 205, s: 1.02, h: 0.9, tx: 46, ty: 38, a: 1 }, io: { x: 640, s: 1.02, h: 1, tx: 0, ty: 0, a: 0 }, dono: 0 },
    { tu: { x: 52, s: 1.06, h: 0.96, tx: 14, ty: 9, a: 1 }, io: { x: 548, s: 1.06, h: 1, tx: 8, ty: 3, a: 1 }, dono: 0 },
    { tu: { x: 62, s: 1.5, h: 1, tx: 0, ty: 0, a: 1 }, io: { x: 538, s: 1.22, h: 1, tx: 0, ty: 0, a: 1 }, dono: 1 }
  ];
  function tra(a, b, t) { return a + (b - a) * t; }
  function dolce(t) { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }
  function persona(p, q, t) { var r = {}; for (var k in p) r[k] = tra(p[k], q[k], t); return r; }

  function corpo(p, verso) {
    var r = 200 * p.s, h = r * p.h;
    x.beginPath(); x.moveTo(p.x, TERRA); x.lineTo(p.x, TERRA - h);
    if (verso > 0) x.ellipse(p.x, TERRA, r, h, 0, -Math.PI / 2, 0); else x.ellipse(p.x, TERRA, r, h, 0, -Math.PI / 2, -Math.PI, true);
    x.closePath();
  }
  function testa(p, verso) {
    x.beginPath(); x.arc(p.x + verso * (60 + p.tx) * p.s, TERRA - (200 * p.h + 68 - p.ty) * p.s, 56 * p.s, 0, Math.PI * 2);
  }
  function disegna(k, respiro) {
    var i = Math.min(2, Math.floor(k)), t = k - i, A = POSE[i], B = POSE[i + 1];
    var tu = persona(A.tu, B.tu, t), io = persona(A.io, B.io, t), dono = tra(A.dono, B.dono, t);
    tu.h *= 1 + respiro * 0.012; io.h *= 1 - respiro * 0.012;                        // respirano piano, uno dopo l'altro
    var u = tela.width / LARGO; x.setTransform(u, 0, 0, u, MARGINE * u, 0); x.clearRect(-MARGINE, 0, LARGO, ALTO);
    x.globalAlpha = io.a; x.fillStyle = BURRO; corpo(io, -1); x.fill(); testa(io, -1); x.fill();
    x.globalAlpha = 1; x.fillStyle = ROSA; corpo(tu, 1); x.fill(); testa(tu, 1); x.fill();
    // lo spazio comune: la parte di chi ascolta che cade dentro chi arriva
    x.save(); corpo(tu, 1); x.clip(); x.globalAlpha = io.a; x.fillStyle = INCONTRO; corpo(io, -1); x.fill(); x.restore();
    // cio' che nasce dall'incontro va a stare dentro chi e' arrivato
    if (dono > 0.001) {
      x.globalAlpha = Math.min(1, dono * 1.6); x.fillStyle = INCONTRO; x.beginPath();
      x.arc(tra(330, tu.x + 0.4 * 200 * tu.s * 0.82, dono), tra(TERRA - 60, TERRA - 0.42 * 200 * tu.s, dono), tra(14, 46, dono), 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1; x.strokeStyle = BOSCO; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(30, TERRA + 1); x.lineTo(570, TERRA + 1); x.stroke();
  }

  var k = 0, meta = 0, visibile = true, giro = 0;
  function leggi() {
    var corsa = racconto.offsetHeight - scena.offsetHeight, p = corsa > 0 ? Math.min(1, Math.max(0, -racconto.getBoundingClientRect().top / corsa)) : 0, u = p * 3.6;
    meta = 0; for (var i = 0; i < 3; i++) meta += dolce((u - i - 0.22) / 0.62);     // muove, poi si ferma: ogni posa ha il suo tempo
  }
  function parole() {
    testi.forEach(function (el, i) {
      var d = k - i, o = Math.max(0, 1 - Math.abs(d) * 2.6);
      el.style.opacity = o; el.style.transform = 'translateY(' + -d * 46 + 'px)'; el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    });
  }
  function passo(ora) {
    giro = 0; if (!visibile) return;
    k += (meta - k) * 0.2; if (Math.abs(meta - k) < 0.0008) k = meta;
    parole(); disegna(k, Math.sin(ora / 1500)); giro = requestAnimationFrame(passo);
  }
  function misura() {
    var d = Math.min(devicePixelRatio || 1, 2); tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientWidth * d * ALTO / LARGO);
    leggi(); if (fermo) disegna(0, 0);
  }
  addEventListener('resize', misura); misura();
  if (fermo) return;                                                               // animazioni ridotte: la pagina mostra i passi in fila
  racconto.classList.add('vivo'); misura(); k = meta;
  addEventListener('scroll', leggi, { passive: true });
  new IntersectionObserver(function (v) { visibile = v[0].isIntersecting; if (visibile && !giro) giro = requestAnimationFrame(passo); }).observe(racconto);
})();

// La citazione puo' essere breve o lunga: la grandezza segue il numero di lettere
(function () {
  var c = document.querySelector('.citazione'), n = c.querySelector('p').textContent.trim().length;
  c.dataset.misura = n > 95 ? 'lunga' : n > 42 ? 'media' : 'breve';
})();
