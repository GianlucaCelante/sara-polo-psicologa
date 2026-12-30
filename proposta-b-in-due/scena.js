/* Ogni frase ha la sua figura, e una sola cosa le attraversa tutte: la massa arancio.
   Ascolto e confronto: due persone, una di fronte all'altra, con una parte in comune.
   Fermarsi: davanti c'e' una montagna, la persona si siede.
   Dare spazio: i due si scostano, la montagna diventa tonda e ha aria intorno.
   Trovare risorse: la stessa massa diventa una scala, e la persona ci sale.
   Rosa e' chi arriva, giallo chi ascolta. Il disegno dipende solo dallo scorrimento, avanti e indietro. */
(function () {
  var racconto = document.querySelector('.racconto'), scena = racconto.querySelector('.scena'), tela = scena.querySelector('canvas'), x = tela.getContext('2d');
  var testi = [].slice.call(scena.querySelectorAll('.passo'));
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROSA = '#f0c6bf', BURRO = '#f6e4b4', INCONTRO = '#e8b087', BOSCO = '#26443c';
  var LARGO = 760, ALTO = 600, MARGINE = 80, TERRA = 540;

  /* x: schiena; s: grandezza; h: quanto e' dritta; tx, ty: testa in avanti e in basso; su: altezza da terra; a: presenza */
  var POSE = [
    { tu: { x: 62, s: 1.42, h: 1, tx: 0, ty: 0, su: 0, a: 1 }, io: { x: 538, s: 1.42, h: 1, tx: 0, ty: 0, su: 0, a: 1 }, terra: [30, 570] },
    { tu: { x: -34, s: 0.86, h: 0.95, tx: 10, ty: 8, su: 0, a: 1 }, io: { x: 690, s: 1.1, h: 1, tx: 0, ty: 0, su: 0, a: 0 }, terra: [-66, 666] },
    { tu: { x: -58, s: 0.88, h: 1, tx: 6, ty: 2, su: 0, a: 1 }, io: { x: 658, s: 0.88, h: 1, tx: 6, ty: 2, su: 0, a: 1 }, terra: [-66, 666] },
    { tu: { x: 256, s: 0.78, h: 1, tx: 0, ty: 0, su: 228, a: 1 }, io: { x: 662, s: 1, h: 1, tx: 0, ty: -8, su: 0, a: 1 }, terra: [-66, 666] }
  ];
  function tra(a, b, t) { return a + (b - a) * t; }
  function dolce(t) { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }
  function parte(t, da, a) { return dolce((t - da) / (a - da)); }
  function persona(p, q, t) { var r = {}; for (var k in p) r[k] = tra(p[k], q[k], t); return r; }

  /* La massa: ogni forma e' lo stesso numero di punti lungo il suo profilo, cosi' una diventa l'altra senza strappi */
  var PUNTI = 240;
  function profilo(v) {
    var L = [0], i, r = []; for (i = 1; i < v.length; i++) L[i] = L[i - 1] + Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]);
    for (var n = 0, j = 1; n <= PUNTI; n++) { var d = L[L.length - 1] * n / PUNTI; while (j < v.length - 1 && L[j] < d) j++; var t = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); r.push([tra(v[j - 1][0], v[j][0], t), tra(v[j - 1][1], v[j][1], t)]); }
    return r;
  }
  function tondo(cx, cy, r) { var v = []; for (var n = 0; n <= PUNTI; n++) { var a = Math.PI / 2 + Math.PI * 2 * n / PUNTI; v.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return v; }
  var MONTE = profilo([[222, 540], [318, 372], [352, 402], [446, 168], [520, 300], [548, 272], [648, 540]]);
  var ALZATA = 57, SCALA = [[-8, 540]]; for (var g = 0; g < 4; g++) SCALA.push([-8 + 88 * g, TERRA - ALZATA * (g + 1)], [g < 3 ? 80 + 88 * g : 420, TERRA - ALZATA * (g + 1)]); SCALA.push([420, 540]);
  var MASSA = [
    MONTE.map(function (q) { return [q[0], TERRA]; }), MONTE, tondo(300, TERRA - 128, 124),
    profilo(SCALA)
  ];

  function corpo(p, verso) {
    var r = 200 * p.s, h = r * p.h, T = TERRA - p.su;
    x.beginPath(); x.moveTo(p.x, T); x.lineTo(p.x, T - h);
    if (verso > 0) x.ellipse(p.x, T, r, h, 0, -Math.PI / 2, 0); else x.ellipse(p.x, T, r, h, 0, -Math.PI / 2, -Math.PI, true);
    x.closePath();
  }
  function testa(p, verso) {
    x.beginPath(); x.arc(p.x + verso * (60 + p.tx) * p.s, TERRA - p.su - (200 * p.h + 68 - p.ty) * p.s, 56 * p.s, 0, Math.PI * 2);
  }
  function disegna(k, ora) {
    var i = Math.min(2, Math.floor(k)), t = k - i, A = POSE[i], B = POSE[i + 1], respiro = Math.sin(ora);
    var tu = persona(A.tu, B.tu, t), io = persona(A.io, B.io, t), m = t;
    var sedile = i === 0 ? parte(t, 0.3, 0.95) : i === 1 ? 1 - parte(t, 0, 0.45) : 0, terra = i === 0 ? parte(t, 0, 0.4) : 1;
    if (i < 2) tu.su = 70 * sedile + 1.3 * sedile;
    if (i === 0) io.a = 1 - parte(t, 0, 0.5); if (i === 1) io.a = parte(t, 0.3, 0.8);
    if (i === 2) {                                                                  // prima nasce la scala, poi si sale, un gradino alla volta
      m = parte(t, 0, 0.5); var c = Math.min(1, Math.max(0, (t - 0.34) / 0.66)) * 4, g = Math.min(3, Math.floor(c)), f = c - g;
      var s = parte(t, 0, 0.42), da = g ? 88 * (g - 1) - 8 : tra(A.tu.x, -72, s);
      tu.s = tra(A.tu.s, 0.6, s) + 0.18 * parte(t, 0.8, 1); tu.x = tra(da, 88 * g - 8, parte(f, 0.18, 1)); tu.su = ALZATA * (g + parte(f, 0, 0.62)) + 3 * Math.min(1, c); tu.ty = tra(A.tu.ty, 0, s); tu.tx = tra(A.tu.tx, 0, s);
    }
    tu.h *= 1 + respiro * 0.012; io.h *= 1 - respiro * 0.012;                        // respirano piano, uno dopo l'altro
    var u = tela.width / LARGO; x.setTransform(u, 0, 0, u, MARGINE * u, 0); x.clearRect(-MARGINE, 0, LARGO, ALTO); x.lineJoin = x.lineCap = 'round';

    if (sedile > 0.001) {                                                           // la panchina, dello stesso tratto della terra
      var alto = TERRA - 70 * sedile, piede = tu.x + 200 * tu.s; x.globalAlpha = Math.min(1, sedile * 3); x.strokeStyle = BOSCO; x.lineWidth = 2.6; x.beginPath();
      x.moveTo(tu.x - 22, alto); x.lineTo(piede - 31, alto); x.moveTo(tu.x + 2, alto); x.lineTo(tu.x + 2, TERRA); x.moveTo(piede - 64, alto); x.lineTo(piede - 64, TERRA); x.stroke();
      x.globalAlpha = 1; x.fillStyle = ROSA; x.fillRect(piede - 30, alto - 4, 30, TERRA - alto + 4);
    }
    var aria = i === 1 ? parte(t, 0.4, 1) : i === 2 ? 1 - parte(t, 0, 0.35) : 0;
    if (aria > 0.001) {                                                             // lo spazio: si apre intorno a cio' che si sta vivendo
      x.save(); x.beginPath(); x.rect(-MARGINE, 0, LARGO, TERRA); x.clip(); x.globalAlpha = aria; x.fillStyle = '#fbeadd'; x.beginPath(); x.arc(300, TERRA - 132, tra(100, 212 + respiro * 5, aria), 0, Math.PI * 2); x.fill(); x.restore();
    }
    x.globalAlpha = io.a; x.fillStyle = BURRO; corpo(io, -1); x.fill(); testa(io, -1); x.fill();

    if (k > 0.001) {                                                                // la massa: montagna, tondo, scala
      var P = MASSA[i], Q = MASSA[i + 1], tonda = i === 1 ? t : i === 2 ? 1 - m : 0, gonfia = 1 + respiro * 0.018 * tonda, n;
      x.globalAlpha = Math.min(1, k * 5); x.fillStyle = x.strokeStyle = INCONTRO; x.lineWidth = i === 0 ? 10 * t : tra(10, 3, i === 2 ? m : 0);
      x.beginPath(); for (n = 0; n <= PUNTI; n++) { var px = tra(P[n][0], Q[n][0], m), py = tra(P[n][1], Q[n][1], m); x.lineTo(300 + (px - 300) * gonfia, TERRA + (py - TERRA) * gonfia - x.lineWidth / 2); } x.closePath(); x.fill(); x.stroke();
      var dentro = i === 1 ? parte(t, 0.55, 1) : i === 2 ? 1 - parte(t, 0, 0.25) : 0;
      if (dentro > 0.001) [['#f0c4a3', 84, 0], ['#f8ddc8', 46, 1.4]].forEach(function (z) {      // cio' che si sta vivendo: si muove piano
        x.globalAlpha = dentro; x.fillStyle = z[0]; x.beginPath(); x.arc(300 + Math.cos(ora * 0.7 + z[2]) * 12, TERRA - 130 + Math.sin(ora * 0.9 + z[2]) * 10, z[1] * tra(0.5, 1, dentro), 0, Math.PI * 2); x.fill();
      });
    }

    x.globalAlpha = 1; x.fillStyle = ROSA; corpo(tu, 1); x.fill(); testa(tu, 1); x.fill();
    if (i === 0) { x.save(); corpo(tu, 1); x.clip(); x.globalAlpha = io.a; x.fillStyle = INCONTRO; corpo(io, -1); x.fill(); x.restore(); }   // la parte in comune
    x.globalAlpha = 1; x.strokeStyle = BOSCO; x.lineWidth = 2.6; x.beginPath(); x.moveTo(tra(A.terra[0], B.terra[0], terra), TERRA + 1); x.lineTo(tra(A.terra[1], B.terra[1], terra), TERRA + 1); x.stroke();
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
    parole(); disegna(k, ora / 1500); giro = requestAnimationFrame(passo);
  }
  function misura() {
    var d = Math.min(devicePixelRatio || 1, 2); tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientWidth * d * ALTO / LARGO);
    leggi(); if (fermo) figure();
  }
  function figure() {                                                               // animazioni ridotte: ogni frase con la sua figura, ferma
    testi.forEach(function (el, i) {
      if (i) { var c = el.querySelector('canvas'); if (!c) { c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); el.insertBefore(c, el.firstChild); } disegna(i, 0); c.width = tela.width; c.height = tela.height; c.getContext('2d').drawImage(tela, 0, 0); }
    });
    disegna(0, 0);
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
