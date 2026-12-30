/* Un filo solo disegna tutta la storia, e la pallina arancio e' cio' che si sta vivendo.
   Ascolto e confronto: il filo va da una persona all'altra, come una voce.
   Fermarsi: ci si siede, e il filo davanti e' un groviglio.
   Dare spazio: in due lo si allarga, e la pallina ha aria intorno.
   Trovare risorse: il filo diventa la scala, si sale tenendo la pallina, e dall'altra parte c'e' chi regge.
   Rosa e' chi arriva, giallo chi ascolta. Il disegno dipende solo dallo scorrimento, avanti e indietro. */
(function () {
  var racconto = document.querySelector('.racconto'), scena = racconto.querySelector('.scena'), tela = scena.querySelector('canvas'), x = tela.getContext('2d');
  var testi = [].slice.call(scena.querySelectorAll('.passo'));
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROSA = '#f0c6bf', BURRO = '#f6e4b4', INCONTRO = '#e8b087', ARIA = '#fbeadd', BOSCO = '#26443c';
  var LARGO = 760, ALTO = 600, MARGINE = 80, TERRA = 540, TRATTO = 5.5, SX = -66, DX = 666, GRADI = Math.PI / 180;

  function tra(a, b, t) { return a + (b - a) * t; }
  function dolce(t) { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); }
  function parte(t, da, a) { return dolce((t - da) / (a - da)); }
  function misto(p, q, t) { var r = {}; for (var k in p) r[k] = tra(p[k], q[k], t); return r; }
  function punti(P, Q, t) { return P.map(function (a, i) { return [tra(a[0], Q[i][0], t), tra(a[1], Q[i][1], t)]; }); }
  /* n + 1 punti a distanza uguale lungo una spezzata */
  function passi(v, n) {
    var L = [0], i, r = [], j = 1; for (i = 1; i < v.length; i++) L[i] = L[i - 1] + Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]);
    for (i = 0; i <= n; i++) { var d = L[L.length - 1] * i / n; while (j < v.length - 1 && L[j] < d) j++; var t = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); r.push([tra(v[j - 1][0], v[j][0], t), tra(v[j - 1][1], v[j][1], t)]); }
    return r;
  }
  /* curva morbida che passa per i punti dati */
  function curva(v, chiusa) {
    var n = v.length, r = [], P = function (i) { return chiusa ? v[(i + n) % n] : v[Math.max(0, Math.min(n - 1, i))]; };
    for (var i = 0; i < (chiusa ? n : n - 1); i++) for (var h = 0, a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2); h < 10; h++) {
      var t = h / 10, q = t * t, w = q * t; r.push([0, 1].map(function (o) { return .5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - e[o]) * q + (3 * b[o] - a[o] - 3 * c[o] + e[o]) * w); }));
    }
    if (!chiusa) r.push(v[n - 1]); return r;
  }
  function arco(cx, cy, r, da, a, n) { var v = []; for (var i = 0; i <= n; i++) { var g = tra(da, a, i / n) * GRADI; v.push([cx + Math.cos(g) * r, cy + Math.sin(g) * r]); } return v; }

  /* La persona, guarda a destra: in piedi e seduta hanno gli stessi punti, il primo e' la base della schiena */
  var IN_PIEDI = [[0, 0], [-5, -66], [6, -134], [38, -168], [74, -148], [96, -104], [107, -66], [112, -38], [113, -14], [109, -1], [80, -1], [52, -1], [24, -1]];
  var SEDUTA = [[0, -62], [-7, -118], [4, -176], [36, -206], [70, -186], [86, -140], [122, -124], [148, -106], [152, -56], [149, -2], [121, -2], [116, -56], [62, -61]];
  /* x: schiena; y: base; s: grandezza; sd: seduta; via: dove il filo lascia la testa, in gradi; a: presenza */
  function persona(p, verso) {
    var f = function (q) { return [p.x + verso * q[0] * p.s, p.y + q[1] * p.s]; }, c = punti(IN_PIEDI, SEDUTA, p.sd), tx = tra(48, 60, p.sd), ty = tra(-213, -249, p.sd), r = 37;
    return {
      corpo: curva(c, true).map(f), testa: f([tx, ty]), r: r * p.s, base: f(c[0]),
      schiena: passi(curva([c[0], c[1], c[2], [c[3][0] - 8, c[3][1] - 4], [tx + r * Math.cos(100 * GRADI), ty + r * Math.sin(100 * GRADI)]]), 24).map(f),
      giro: arco(tx, ty, r, 100, p.via, 60).map(f)
    };
  }
  var POSE = [
    { tu: { x: 28, y: TERRA, s: 1.38, sd: 0, via: -300, a: 1 }, io: { x: 572, y: TERRA, s: 1.38, sd: 0, via: -300, a: 1 }, palla: [300, 236, 25], aria: [300, 236, 46], filo: 1 },
    { tu: { x: -34, y: TERRA, s: 1.2, sd: 1, via: -352, a: 1 }, io: { x: 690, y: TERRA, s: 1, sd: 0, via: -300, a: 0 }, palla: [410, 216, 30], aria: [410, 216, 60], filo: 0 },
    { tu: { x: -60, y: TERRA, s: 0.98, sd: 0, via: -300, a: 1 }, io: { x: 660, y: TERRA, s: 0.98, sd: 0, via: -300, a: 1 }, palla: [300, 300, 44], aria: [300, 300, 160], filo: 1 },
    { tu: { x: 196, y: TERRA - 232, s: 0.86, sd: 0, via: -310, a: 1 }, io: { x: 660, y: TERRA, s: 1.02, sd: 0, via: -300, a: 1 }, palla: [384, 106, 27], aria: [384, 106, 46], filo: 1 }
  ];
  /* La scala: il filo la disegna mentre la persona sale */
  var ALZATA = 58, PEDATA = 68;

  /* Il filo in aria, tra una testa e l'altra: quattro disegni con gli stessi punti */
  var ARIA_N = 420;                                                             // 60 + 300 + 61 punti
  function groviglio(cx, cy) {
    var v = [], n = 260; for (var i = 0; i <= n; i++) { var q = i / n, a = Math.PI / 2 - q * Math.PI * 2 * 8.4, r = 72 + 34 * Math.sin(q * 17 + .6), w = 46 * Math.min(1, q * 8); v.push([cx + w * Math.cos(q * 23 + 2) + r * Math.cos(a) * (1.06 + .25 * Math.sin(q * 31)), cy + w * Math.sin(q * 19 + 1) + r * Math.sin(a) * (1 + .25 * Math.cos(q * 27))]); }
    return v;
  }
  function anelli(cx, cy, r) { return arco(cx, cy, r, 90, -270, 40).concat(arco(cx + r * .035, cy + r * .075, r * .925, 90, -270, 40), arco(cx - r * .04, cy + r * .13, r * .87, 90, -270, 40)); }
  function volo(i) {                                                                // tre tratti: si parte, si gira, si arriva. Stessi punti per tratto, cosi' i giri si stringono e si allargano senza spigoli
    var a = persona(POSE[i].tu, 1).giro[60], b = persona(POSE[i].io, -1).giro[60], v;
    if (i === 0) v = [[a, [176, 292], [240, 288], [300, 286]], arco(300, 236, 50, 90, -270, 60), [[300, 286], [360, 288], [424, 292], b]];
    if (i === 1) { var gr = groviglio(410, 214), z = gr[gr.length - 1]; v = [[a, [a[0] + 4, a[1] - 52], [a[0] + 40, a[1] - 108], [a[0] + 104, a[1] - 96], [260, 232], [330, 296], gr[0]], gr, [z, [z[0] + 1, z[1] + 5], [z[0] + 1, z[1] + 9]]]; }
    if (i === 2) v = [[a, [60, 404], [160, 446], [300, 460]], anelli(300, 300, 160), [[300, 460], [440, 446], [540, 404], b]];
    if (i === 3) v = [[a, [284, 164], [330, 157], [384, 154]], anelli(384, 106, 48), [[384, 154], [446, 166], [498, 258], [548, 338], b]];
    return passi(curva(v[0]), 59).concat(passi(v[1], 299), passi(curva(v[2]), 60));
  }
  var VOLI = [0, 1, 2, 3].map(volo);

  function traccia(v, fino) { x.beginPath(); x.moveTo(v[0][0], v[0][1]); for (var i = 1; i < (fino || v.length); i++) x.lineTo(v[i][0], v[i][1]); }
  function macchia(v) { traccia(v); x.closePath(); x.fill(); }
  function tondo(c, r) { x.beginPath(); x.arc(c[0], c[1], Math.max(0, r), 0, Math.PI * 2); x.fill(); }

  function disegna(k, ora, nato) {
    var i = Math.min(2, Math.floor(k)), t = k - i, A = POSE[i], B = POSE[i + 1], respiro = Math.sin(ora), a = t, terra1;
    var tu = misto(A.tu, B.tu, t), io = misto(A.io, B.io, t);
    if (i === 0) { tu.sd = parte(t, 0.2, 1); io.a = 1 - parte(t, 0, 0.45); }
    if (i === 1) { tu.sd = 1 - parte(t, 0, 0.7); io.a = parte(t, 0.25, 0.75); }
    if (i === 2) {                                                                  // si sale un gradino alla volta, e il gradino si disegna sotto i piedi
      a = parte(t, 0, 0.72); var c = Math.min(1, Math.max(0, (t - 0.2) / 0.8)) * 4, g = Math.min(3, Math.floor(c)), f = c - g, su = parte(f, 0, 0.7), avanti = parte(f, 0.08, 0.86);
      tu.s = tra(A.tu.s, B.tu.s, parte(t, 0, 0.4)); tu.y = TERRA - ALZATA * (g + su); tu.x = tra(g ? -8 + PEDATA * (g - 1) : tra(A.tu.x, -14, parte(t, 0, 0.2)), g ? -8 + PEDATA * g : -8, avanti);
    }
    var P = persona(tu, 1), Q = persona(io, -1), sedile = P.base[1];

    // il filo, dal terreno a sinistra al terreno a destra
    if (i === 2) { var v = [[SX, TERRA], [-8, TERRA]]; for (var n = 1; n <= g; n++) v.push([-8 + PEDATA * (n - 1), TERRA - ALZATA * n], [-8 + PEDATA * n, TERRA - ALZATA * n]); if (!g && !f) v.pop(); v.push(P.base); terra1 = v; }
    else { var gamba = tu.x - 22 * tu.sd; terra1 = [[SX, TERRA], [gamba, TERRA], [gamba, sedile], P.base]; }
    var aria = punti(VOLI[i], VOLI[i + 1], a), da = P.giro[60], ad = Q.giro[60], N = ARIA_N, tieni = i === 0 ? 1 - parte(t, 0.4, 0.9) : i === 1 ? parte(t, 0.1, 0.6) : 1, d0 = [da[0] - aria[0][0], da[1] - aria[0][1]], d1 = [(ad[0] - aria[N][0]) * tieni, (ad[1] - aria[N][1]) * tieni];
    aria = aria.map(function (q, n) { var u = Math.pow(1 - n / N, 5), w = Math.pow(n / N, 5), o = Math.sin(n / N * Math.PI) * 2.4; return [q[0] + d0[0] * u + d1[0] * w + Math.sin(ora * 0.8 + n / 34) * o, q[1] + d0[1] * u + d1[1] * w + Math.cos(ora * 0.7 + n / 29) * o]; });
    var primo = (nato < 1 ? passi(terra1, 40) : terra1).concat(P.schiena, P.giro, aria), secondo = Q.giro.slice().reverse().concat(Q.schiena.slice().reverse(), [Q.base, [DX, TERRA]]);
    var filo = i === 0 ? 1 - parte(t, 0, 0.5) : i === 1 ? parte(t, 0.4, 1) : 1;
    var tutto = primo.concat(secondo), fino = Math.round((primo.length + secondo.length * filo) * nato);

    var u = tela.width / LARGO; x.setTransform(u, 0, 0, u, MARGINE * u, 0); x.clearRect(-MARGINE, 0, LARGO, ALTO); x.lineJoin = x.lineCap = 'round';
    var palla = A.palla.map(function (q, n) { return tra(q, B.palla[n], a); }), largo = A.aria.map(function (q, n) { return tra(q, B.aria[n], a); });
    palla[0] += Math.cos(ora * 0.7) * 3; palla[1] += Math.sin(ora * 0.9) * 3; var colore = parte(nato, 0.1, 1);
    if (i === 2) { x.globalAlpha = parte(t, 0.05, 0.4); x.fillStyle = ARIA; x.beginPath(); x.moveTo(-8, TERRA); for (n = 1; n < 5; n++) { var h = TERRA - ALZATA * n * parte(t, 0.02 * n, 0.3 + 0.03 * n); x.lineTo(-8 + PEDATA * (n - 1), h); x.lineTo(n < 4 ? -8 + PEDATA * n : 330, h); } x.lineTo(330, TERRA); x.fill(); }
    x.globalAlpha = colore; x.fillStyle = ARIA; tondo(largo, largo[2] + respiro * 2);
    x.save(); x.beginPath(); x.rect(-MARGINE, 0, LARGO, TERRA + 1); x.clip();
    x.globalAlpha = io.a * colore; x.fillStyle = BURRO; macchia(Q.corpo); tondo(Q.testa, Q.r);
    x.globalAlpha = colore; x.fillStyle = ROSA; macchia(P.corpo); tondo(P.testa, P.r); x.restore();
    x.fillStyle = INCONTRO; tondo(palla, palla[2] + respiro * 1.2);
    x.globalAlpha = 1; x.strokeStyle = BOSCO; x.lineWidth = TRATTO;
    traccia([[SX, TERRA], [tra(SX, DX, Math.min(1, nato * 1.4)), TERRA]]); x.stroke();
    if (tu.sd > 0.01) { x.globalAlpha = Math.min(1, tu.sd * 2); traccia([P.base, [tu.x + 96 * tu.s, sedile], [tu.x + 96 * tu.s, TERRA]]); x.stroke(); x.globalAlpha = 1; }
    if (i === 2 && t > 0.8) {                                                       // l'ultimo tratto chiude la scala
      var bordo = passi([[196, TERRA - ALZATA * 4], [330, TERRA - ALZATA * 4], [330, TERRA]], 60); traccia(bordo, Math.max(2, Math.round(61 * parte(t, 0.8, 1)))); x.stroke();
    }
    traccia(tutto, Math.max(2, fino)); x.stroke();
  }

  var k = 0, meta = 0, visibile = true, giro = 0, inizio = 0, nato = 0;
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
    parole(); if (!inizio) inizio = ora; disegna(k, ora / 1500, k > 0.02 || nato >= 1 ? nato = 1 : nato = dolce((ora - inizio) / 1700 + 0.12)); giro = requestAnimationFrame(passo);
  }
  function misura() {
    var d = Math.min(devicePixelRatio || 1, 2); tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientWidth * d * ALTO / LARGO);
    leggi(); if (fermo) figure();
  }
  function figure() {                                                               // animazioni ridotte: ogni frase con la sua figura, ferma
    testi.forEach(function (el, i) {
      if (i) { var c = el.querySelector('canvas'); if (!c) { c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); el.insertBefore(c, el.firstChild); } disegna(i, 0, 1); c.width = tela.width; c.height = tela.height; c.getContext('2d').drawImage(tela, 0, 0); }
    });
    disegna(0, 0, 1);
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
