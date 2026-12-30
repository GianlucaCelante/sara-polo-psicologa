/* Note sulle proposte: un tastino in fondo alla pagina attiva la modalita', poi si tocca il punto da commentare.
   Con il server (cartella server, Dockerfile) le note si salvano li' e le vede chiunque apra il sito. Se e' spento aspettano nel browser e partono dopo.
   Senza server restano nel browser e si inviano con WhatsApp, email o copia: il messaggio ha un link che le mostra al loro posto.
   Serve solo per la demo: per toglierlo basta eliminare questo file e la riga <script> nelle tre pagine. */
(function () {
  var NOME = document.currentScript.dataset.nome, QUI = location.pathname.replace(/index\.html$/, ''), BASE = QUI.replace(/[^\/]+\/$/, '');
  var CHIAVE = 'note-proposte:' + BASE, ACCESO = 'note-accese:' + BASE, memoria = {};
  var attiva = false, lettura = false, note = [], aperta = null, ospite, radice, segni, giro = 0;

  /* Il server risponde accanto al sito (container) oppure, quando le pagine stanno su GitHub, all'indirizzo scritto in assets/server.json */
  var PAGINA = QUI.slice(BASE.length, -1), SU_GITHUB = /\.github\.io$/.test(location.hostname), API = SU_GITHUB ? null : BASE + 'api/note', daUnire = false, invio = null, muto = false;   // muto: il server c'e' ma ora non risponde
  function indirizzo() {
    if (API !== null) return Promise.resolve();
    return fetch(BASE + 'assets/server.json?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
      var u = String(v.server || '').replace(/\/+$/, ''); API = /^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(u) ? u + '/api/note' : ''; if (API) archivio = true;   // c'e' un server: anche se ora e' spento, le note aspettano lui
    }).catch(function () { /* senza rete si riprova la volta dopo */ });
  }
  var archivio = false, salvate = [], avviso = '';                                  // archivio: c'e' un server. salvate: tutte le note che conserva

  function chiama(metodo, via, dati) {
    return fetch(API + via, { method: metodo, cache: 'no-store', headers: dati ? { 'Content-Type': 'application/json' } : {}, body: dati && JSON.stringify(dati), signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined })
      .then(function (r) { if (r.ok) return r.json(); var e = new Error('stato ' + r.status); e.stato = r.status; throw e; });
  }
  function spedisci(n, pagina, nome) { return chiama('POST', '', { pagina: pagina, nome: nome, e: n.e, x: n.x, y: n.y, q: n.q, su: n.su, t: n.t, k: n.k = n.k || chiave() }).then(function (v) { if (!salvate.some(function (s) { return s.id === v.id; })) salvate.push(v); return v; }); }
  function chiave() { var a = crypto.getRandomValues(new Uint8Array(16)), s = ''; a.forEach(function (b) { s += (b + 256).toString(16).slice(1); }); return s; }   // la stessa nota spedita due volte resta una sola
  /* legge le note dal server e ci porta quelle rimaste in sospeso nel browser */
  function carica() {
    return indirizzo().then(function () {
      if (!API) return;
      return chiama('GET', '').then(function (v) { if (!v || !Array.isArray(v.note)) throw new SyntaxError(); archivio = true; muto = false; salvate = v.note; return svuota(); })
        .catch(function (e) { archivio = archivio || e.stato >= 500 || (!e.stato && !(e instanceof SyntaxError)); muto = archivio; });
    }).then(unisci);
  }
  function svuota() {                                                               // una alla volta, rileggendo ogni volta cosa resta: intanto se ne possono scrivere altre
    if (invio) return invio;
    var avanti = function () {
      var t = leggiTutte(), p = Object.keys(t)[0], n = p && t[p].note[0]; if (!n) return;
      if (!n.k) { n.k = chiave(); conserva(t); }
      return spedisci(n, p.slice(BASE.length, -1), t[p].nome).then(function () {
        t = leggiTutte(); if (t[p]) { t[p].note = t[p].note.filter(function (v) { return v.k !== n.k; }); if (!t[p].note.length) delete t[p]; conserva(t); } return avanti();
      });
    };
    return invio = Promise.resolve().then(avanti).catch(function () { /* restano in sospeso, si riprova dopo */ }).then(function () { invio = null; });
  }
  function unisci() {
    if (foglio && !foglio.hidden && aperta) { daUnire = true; return; } daUnire = false;   // non si toccano le note mentre se ne scrive una
    var s = (leggiTutte()[QUI] || {}).note || []; note = archivio ? salvate.filter(function (n) { return n.pagina === PAGINA; }).concat(s) : s;
  }
  function sospese() { var t = leggiTutte(), n = 0; for (var k in t) n += t[k].note.length; return archivio ? n : 0; }
  function conserva(t) { memoria = t; try { localStorage.setItem(CHIAVE, JSON.stringify(t)); } catch (e) { /* navigazione privata: restano finche' la pagina e' aperta */ } }

  function leggiTutte() { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { return memoria; } }
  function salva() {
    var t = leggiTutte(), v = note.filter(function (n) { return !n.id; }); if (v.length) t[QUI] = { nome: NOME, note: v.map(function (n) { return { e: n.e, x: n.x, y: n.y, q: n.q, su: n.su, t: n.t, k: n.k = n.k || chiave() }; }) }; else delete t[QUI];
    conserva(t);
  }
  function ricorda(si) { try { si ? sessionStorage.setItem(ACCESO, '1') : sessionStorage.removeItem(ACCESO); } catch (e) { /* niente */ } }
  function ricordato() { try { return sessionStorage.getItem(ACCESO) === '1'; } catch (e) { return false; } }

  /* --- dove sta una nota: l'elemento toccato, il punto al suo interno e, nelle scene animate, a che punto dello scorrimento --- */
  function percorso(el) { var p = []; while (el && el !== document.body) { p.unshift([].indexOf.call(el.parentElement.children, el)); el = el.parentElement; } return p.join('.'); }
  function trova(n) { var el = document.body; if (n.e) n.e.split('.').every(function (i) { return (el = el && el.children[+i]); }); return el || null; }
  function fissa(el) { for (; el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).position === 'sticky') return el; return null; }
  function avanzamento(f) { var c = f.parentElement.getBoundingClientRect(); return -c.top / Math.max(1, c.height - f.offsetHeight); }
  function pulito(el) { return (el.innerText || '').replace(/\s+/g, ' ').trim(); }
  function corto(t) { return t.length > 64 ? t.slice(0, 61).replace(/\s+\S*$/, '') + '…' : t; }
  function siVede(el, fino) {
    var r = el.getBoundingClientRect(), o = 1; if (!r.width || r.bottom < 0 || r.top > innerHeight) return false;
    for (; el && el !== fino; el = el.parentElement) o *= +getComputedStyle(el).opacity; return o > 0.4;
  }
  function titolo(el, f, prima) {
    var s = el.closest('section'), dentro = f && !(s && f.contains(s)) ? f : s, tutti = dentro ? [].slice.call(dentro.querySelectorAll('.citazione p, h2, .dentro')) : [];
    if (dentro === f && f) tutti = tutti.filter(function (t) { return siVede(t, f); });
    return tutti.length ? prima + '«' + corto(pulito(tutti[0])) + '»' : f ? 'immagine di apertura' : 'questa parte';
  }
  function punto(el, x, y) {
    var f = fissa(el), t = el.closest('[role="img"], h1, h2, h3, p, li, dt, dd, summary, a, button'), d = [].filter.call(document.querySelectorAll('canvas'), function (c) { var b = c.getBoundingClientRect(); return b.width && x > b.left && x < b.right && y > b.top && y < b.bottom; })[0];
    var a = t && pulito(t) ? t : d || f || el.closest('section, footer, main') || document.body, r = a.getBoundingClientRect();
    return { e: percorso(a), x: +((x - r.left) / r.width).toFixed(4), y: +((y - r.top) / r.height).toFixed(4), q: f ? +avanzamento(f).toFixed(4) : null, su: a === t ? '«' + corto(pulito(t)) + '»' : titolo(el, f, d ? 'disegno di ' : 'vicino a ') };
  }
  function vai(n) {
    var el = trova(n), d = el && el.closest('details'), f, y; if (!el) return; if (d && !el.closest('summary')) d.open = true; f = fissa(el);
    if (f && n.q !== null) { var c = f.parentElement, r = c.getBoundingClientRect(); y = r.top + scrollY + n.q * (r.height - f.offsetHeight); }
    else { var b = el.getBoundingClientRect(); y = b.top + scrollY + b.height * n.y - innerHeight * 0.42; }
    scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }

  /* --- interfaccia, isolata dagli stili della pagina --- */
  var STILE = ':host{all:initial;position:fixed;inset:0;z-index:2147483000;pointer-events:none;font:400 1rem/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1b2524}'
    + '*{box-sizing:border-box}button,a,textarea{font:inherit;color:inherit}button{cursor:pointer;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}'
    + ':focus-visible{outline:3px solid #cb9a45;outline-offset:2px}'
    + '.segno{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;border:0;background:none;pointer-events:auto;display:grid;place-items:center}'
    + '.segno span{width:30px;height:30px;border-radius:50% 50% 50% 4px;background:#1b2524;color:#fff;border:2px solid #fff;box-shadow:0 2px 8px rgb(0 0 0/.35);display:grid;place-items:center;font-size:.875rem;font-weight:600;line-height:1}'
    + '.segno.su span{background:#cb9a45;color:#1b2524}'
    + '.barra{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));width:min(26rem,calc(100% - 24px));display:flex;align-items:center;gap:8px;padding:8px 8px 8px 18px;border-radius:14px;background:#1b2524;color:#fff;box-shadow:0 6px 24px rgb(0 0 0/.3);pointer-events:auto}'
    + '.barra p{flex:1;margin:0;padding-right:6px;line-height:1.25;font-size:.9375rem}'
    + '.t{min-height:44px;padding:0 14px;border-radius:9px;border:1px solid transparent;background:#fff;color:#1b2524;font-weight:600;white-space:nowrap;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}'
    + '.t.v{background:transparent;color:inherit;border-color:currentColor;font-weight:500}.t.s{background:#1b2524;color:#fff}.t.n{background:none;font-weight:500;text-decoration:underline;text-underline-offset:3px;padding:0 8px}'
    + '.foglio{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + var(--tastiera,0px) + env(safe-area-inset-bottom));width:min(27rem,calc(100% - 24px));max-height:calc(100% - 24px - var(--tastiera,0px));overflow:auto;overscroll-behavior:contain;padding:18px;border-radius:14px;background:#fff;box-shadow:0 10px 40px rgb(0 0 0/.35);pointer-events:auto}'
    + '.foglio h2{margin:0 0 4px;font-size:1.125rem;font-weight:650;line-height:1.3}.foglio p{margin:0;overflow-wrap:anywhere}.su-cosa{color:#4c5a58;font-size:.9375rem}'
    + 'textarea{display:block;width:100%;margin:12px 0;padding:10px 12px;min-height:6.2em;border:1px solid #87938f;border-radius:9px;background:#fff;resize:vertical;font-size:1rem}'
    + '.riga{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.riga .fine{margin-left:auto}'
    + '.elenco{list-style:none;margin:12px 0 16px;padding:0}.elenco li{padding:10px 0;border-top:1px solid #d5dcda}.elenco .pagina{font-weight:650;border:0;padding:12px 0 6px}.elenco .riga{margin-top:2px;margin-left:-8px}.elenco p+p{margin-top:2px}'
    + 'button:disabled{opacity:.55;cursor:default}.testo{white-space:pre-wrap}.esito{margin-top:10px!important;font-size:.9375rem;color:#4c5a58}';
  function crea(tag, classe, testo, su) { var e = document.createElement(tag); if (classe) e.className = classe; if (testo != null) e.textContent = testo; if (tag === 'button') e.type = 'button'; if (su) e.addEventListener('click', su); return e; }
  function metti(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function quante(n) { return n === 1 ? '1 nota' : n + ' note'; }

  var barra, foglio, stile;
  function monta() {
    if (ospite) return; ospite = crea('div'); radice = ospite.attachShadow({ mode: 'open' }); ospite.lang = 'it';
    metti(radice, crea('style', '', STILE), segni = crea('div'), barra = crea('div', 'barra'), foglio = crea('div', 'foglio')); foglio.hidden = true; foglio.setAttribute('role', 'dialog');
    document.body.appendChild(ospite); stile = crea('style', '', 'html.con-note body *{cursor:crosshair!important}@media (hover:none){html.con-note body *{cursor:pointer!important}}html.con-note{-webkit-tap-highlight-color:transparent}'); document.head.appendChild(stile);
    if (window.visualViewport) { var tasti = function () { ospite.style.setProperty('--tastiera', Math.max(0, Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop)) + 'px'); }; visualViewport.addEventListener('resize', tasti); visualViewport.addEventListener('scroll', tasti); }
  }
  function disegnaSegni() {
    segni.textContent = ''; note.forEach(function (n, i) {
      var b = crea('button', 'segno' + (aperta === n ? ' su' : ''), null, function () { lettura ? leggi(i) : scrivi(n, false); }); b.setAttribute('aria-label', 'Nota ' + (i + 1) + ': ' + n.t); metti(b, crea('span', '', i + 1)); n.b = b; segni.appendChild(b);
    });
    if (aperta && note.indexOf(aperta) < 0) { var p = crea('button', 'segno su'); p.tabIndex = -1; metti(p, crea('span', '', note.length + 1)); aperta.b = p; segni.appendChild(p); }
  }
  function segui() {
    if (!attiva) return; giro = requestAnimationFrame(segui);
    note.concat(aperta && note.indexOf(aperta) < 0 ? [aperta] : []).forEach(function (n) {
      if (!n.b) return; var el = trova(n), r = el && el.getBoundingClientRect(), f = el && n.q !== null && fissa(el), vis = r && r.width > 0 && (!f || Math.abs(avanzamento(f) - n.q) < 0.05);
      n.b.hidden = !vis; if (vis) n.b.style.transform = 'translate(' + Math.min(innerWidth - 18, Math.max(18, r.left + r.width * n.x)) + 'px,' + (r.top + r.height * n.y) + 'px)';
    });
  }
  function faiBarra() {
    barra.textContent = ''; barra.hidden = !foglio.hidden; var tot = lettura ? note.length : conta();
    if (lettura) return metti(barra, crea('p', '', quante(tot)), crea('button', 't', 'Leggi', function () { leggi(0); }), crea('button', 't v', 'Chiudi', spegni));
    var via = sospese(), p = crea('p', '', avviso || (via ? quante(via) + (via === 1 ? ' in attesa di invio' : ' in attesa di invio') : 'Tocca il punto da commentare')); p.setAttribute('role', 'status');
    metti(barra, p, tot ? crea('button', 't', (archivio ? 'Note (' : 'Invia (') + tot + ')', rivedi) : null, crea('button', 't v', 'Esci', spegni));
  }
  function conta() { var t = leggiTutte(), n = 0; for (var k in t) if (k !== QUI) n += t[k].note.length; if (archivio) salvate.forEach(function (s) { if (s.pagina !== PAGINA) n++; }); return n + note.length; }
  function chiudi() { aperta = null; foglio.hidden = true; foglio.textContent = ''; if (daUnire) unisci(); disegnaSegni(); faiBarra(); }
  function apri(etichetta) { foglio.textContent = ''; foglio.hidden = false; foglio.scrollTop = 0; foglio.setAttribute('aria-label', etichetta); faiBarra(); }

  function scrivi(n, nuova) {
    aperta = n; disegnaSegni(); apri('Scrivi una nota'); var area = crea('textarea'); area.value = n.t || ''; area.placeholder = 'Cosa ti piace o cosa cambieresti?'; area.setAttribute('aria-label', 'La tua nota');
    var esito = crea('p', 'esito'), occupato = false; esito.setAttribute('role', 'status');
    var attendi = function (si) { occupato = si; [].forEach.call(foglio.querySelectorAll('button'), function (b) { b.disabled = si; }); esito.textContent = si ? 'Salvo…' : ''; };
    var fatto = function (testo) { avviso = testo; clearTimeout(fatto.t); fatto.t = setTimeout(function () { avviso = ''; if (attiva && foglio.hidden) faiBarra(); }, 2600); if (aperta === n) chiudi(); };
    var male = function (e) { attendi(false); esito.textContent = e.stato === 404 ? 'Questa nota è già stata eliminata.' : 'Non riesco a salvare. Controlla la connessione e riprova.'; };
    var ok = function () {
      var t = area.value.trim(); if (occupato) return; if (!t) return area.focus();
      if (!archivio || (!nuova && !n.id)) { n.t = t; if (nuova) note.push(n); salva(); return chiudi(); }
      attendi(true);
      if (nuova) { n.t = t; spedisci(n, PAGINA, NOME).then(function () { daUnire = true; fatto('Nota salvata'); }, function () { note.push(n); salva(); fatto(''); }); }   // se il server non risponde la nota resta qui, in sospeso
      else chiama('PUT', '/' + n.id, { t: t }).then(function () { n.t = t; fatto('Nota salvata'); }, male);
    };
    var via = function () {
      if (occupato) return; var togli = function () { note = note.filter(function (s) { return s !== n; }); salvate = salvate.filter(function (s) { return s !== n; }); salva(); };
      if (!n.id) { togli(); return chiudi(); } attendi(true); chiama('DELETE', '/' + n.id).then(function () { togli(); fatto('Nota eliminata'); }, function (e) { if (e.stato === 404) { togli(); fatto('Nota eliminata'); } else male(e); });
    };
    area.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ok(); });
    metti(foglio, crea('h2', '', nuova ? 'Nuova nota' : 'Nota ' + (note.indexOf(n) + 1)), crea('p', 'su-cosa', 'Su: ' + n.su), area,
      metti(crea('div', 'riga'), crea('button', 't s', 'Salva', ok), crea('button', 't v', 'Annulla', chiudi), nuova ? null : crea('button', 't n fine', 'Elimina', via)), esito);
    area.focus({ preventScroll: true });
  }
  function leggi(i) {
    var n = note[i]; vai(n); aperta = n; disegnaSegni(); apri('Nota ' + (i + 1)); var k = note.length;
    metti(foglio, crea('h2', '', 'Nota ' + (i + 1) + ' di ' + k), crea('p', 'su-cosa', 'Su: ' + n.su)); var t = crea('p', 'testo', n.t); t.style.margin = '10px 0 16px';
    metti(foglio, t, metti(crea('div', 'riga'), k > 1 ? crea('button', 't s', 'Successiva', function () { leggi((i + 1) % k); }) : null, crea('button', 't v', 'Chiudi', chiudi))); foglio.querySelector('button').focus({ preventScroll: true });
  }

  /* --- invio --- */
  function b64(u) { var s = ''; u.forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function da64(s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }
  function flusso(u, f) { return new Response(new Blob([u]).stream().pipeThrough(f)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function impacchetta(v) {
    var u = new TextEncoder().encode(JSON.stringify(v.map(function (n) { return [n.e, n.x, n.y, n.q, n.su, n.t]; })));
    try { return flusso(u, new CompressionStream('deflate-raw')).then(function (z) { return 'z' + b64(z); }, function () { return 'p' + b64(u); }); } catch (e) { return Promise.resolve('p' + b64(u)); }
  }
  function spacchetta(s) {
    return (s[0] === 'z' ? flusso(da64(s.slice(1)), new DecompressionStream('deflate-raw')) : Promise.resolve(da64(s.slice(1)))).then(function (u) {
      return JSON.parse(new TextDecoder().decode(u)).map(function (n) { return { e: String(n[0]), x: +n[1], y: +n[2], q: n[3] === null ? null : +n[3], su: String(n[4]), t: String(n[5]) }; });
    });
  }
  function messaggio(tutte) {
    var k = Object.keys(tutte).sort();
    return Promise.all(k.map(function (p) { return impacchetta(tutte[p].note); })).then(function (z) {
      return 'Le mie note sul sito\n\n' + k.map(function (p, i) {
        return tutte[p].nome.toUpperCase() + '\n' + tutte[p].note.map(function (n, j) { return (j + 1) + '. ' + n.su + '\n' + n.t; }).join('\n\n') + '\n\nVedile sulla pagina:\n' + location.origin + p + '#note=' + z[i];
      }).join('\n\n');
    });
  }
  /* con il server: l'elenco di tutte le note, ognuna porta al suo posto */
  function elenco() {
    var via = sospese(), tutte = leggiTutte(), lista = crea('ul', 'elenco'), gruppi = {}; apri('Tutte le note');
    salvate.forEach(function (n) { (gruppi[n.pagina] = gruppi[n.pagina] || { nome: n.nome, note: [] }).note.push(n); });
    for (var k in tutte) { var g = k.slice(BASE.length, -1); gruppi[g] = gruppi[g] || { nome: tutte[k].nome, note: [] }; gruppi[g].note = gruppi[g].note.concat(g === PAGINA ? note.filter(function (n) { return !n.id; }) : tutte[k].note); }
    Object.keys(gruppi).sort().forEach(function (p) {
      metti(lista, crea('li', 'pagina', gruppi[p].nome)); gruppi[p].note.forEach(function (n) {
        var apre = null; if (p === PAGINA) apre = crea('button', 't n', 'Vai', function () { vai(n); scrivi(n, false); }); else if (n.id) { apre = crea('a', 't n', 'Vai'); apre.href = BASE + p + '/#nota=' + n.id; }
        metti(lista, metti(crea('li'), crea('p', 'su-cosa', n.su + (n.id ? '' : ' (in attesa di invio)')), crea('p', 'testo', n.t), apre && metti(crea('div', 'riga'), apre)));
      });
    });
    var tot = conta(), riga = crea('div', 'riga'), esito = crea('p', 'esito'); esito.setAttribute('role', 'status');
    metti(foglio, crea('h2', '', tot ? quante(tot) : muto ? 'Note non disponibili' : 'Ancora nessuna nota'), muto ? crea('p', 'su-cosa', 'Ora non riesco a leggere le note già salvate. Non sono perse: riprova tra poco.') : null, lista, riga, esito);
    if (via || muto) metti(riga, crea('button', 't s', 'Riprova', function () { esito.textContent = 'Un momento…'; carica().then(function () { disegnaSegni(); elenco(); if (sospese()) foglio.querySelector('.esito').textContent = 'Ora non riesco a inviarle. Restano su questo dispositivo e partono da sole quando riapri il sito.'; }); }));
    if (via) {
      var wa = crea('a', 't v', 'Invia con WhatsApp'); wa.target = '_blank'; wa.rel = 'noopener'; messaggio(tutte).then(function (m) { wa.href = 'https://wa.me/?text=' + encodeURIComponent(m); });
      metti(riga, wa);
    }
    metti(riga, crea('button', 't v', 'Chiudi', chiudi)); foglio.querySelector('a, button').focus({ preventScroll: true });
  }
  function rivedi() {
    if (archivio) return elenco();
    salva(); var tutte = leggiTutte(), lista = crea('ul', 'elenco'), piu = Object.keys(tutte).length > 1; apri('Rivedi e invia le note');
    Object.keys(tutte).sort().forEach(function (p) {
      if (piu) metti(lista, crea('li', 'pagina', tutte[p].nome));
      (p === QUI ? note : tutte[p].note).forEach(function (n) {
        metti(lista, metti(crea('li'), crea('p', 'su-cosa', n.su), crea('p', 'testo', n.t), p === QUI ? metti(crea('div', 'riga'), crea('button', 't n', 'Modifica', function () { vai(n); scrivi(n, false); })) : null));
      });
    });
    var wa = crea('a', 't s', 'WhatsApp'), ma = crea('a', 't v', 'Email'), co = crea('button', 't v', 'Copia'), esito = crea('p', 'esito'); esito.setAttribute('role', 'status'); wa.target = '_blank'; wa.rel = 'noopener';
    metti(foglio, crea('h2', '', 'Invia ' + (conta() === 1 ? 'la nota' : 'le ' + conta() + ' note')), lista, metti(crea('div', 'riga'), wa, ma, co, crea('button', 't n fine', 'Indietro', chiudi)), esito);
    messaggio(tutte).then(function (m) {                                            // i link sono pronti prima del tocco, cosi' il telefono non li blocca
      wa.href = 'https://wa.me/?text=' + encodeURIComponent(m); ma.href = 'mailto:?subject=' + encodeURIComponent('Le mie note sul sito') + '&body=' + encodeURIComponent(m.replace(/\n/g, '\r\n'));
      co.addEventListener('click', function () {
        var fatto = function () { esito.textContent = 'Copiato: incollalo in un messaggio.'; }, amano = function () { var a = crea('textarea'); a.value = m; a.readOnly = true; metti(foglio, a); a.select(); esito.textContent = 'Seleziona e copia questo testo.'; };
        navigator.clipboard ? navigator.clipboard.writeText(m).then(fatto, amano) : amano();
      });
    });
    foglio.querySelector('a, button').focus({ preventScroll: true });
  }

  /* --- accendi e spegni --- */
  function tocco(e) {
    if (lettura || e.target === ospite) return; e.preventDefault(); e.stopImmediatePropagation(); if (!foglio.hidden) { var a = foglio.querySelector('textarea'); if (!a || !a.value.trim()) chiudi(); return; }
    var x = e.clientX, y = e.clientY; if (!x && !y) { var r = e.target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    scrivi(punto(e.target, x, y), true);
  }
  function tasto(e) { if (e.key === 'Escape') foglio.hidden ? spegni() : chiudi(); }
  function accendi() {
    if (attiva) return; attiva = true; monta(); ospite.hidden = false; ospite.style.display = ''; document.documentElement.classList.toggle('con-note', !lettura); disegnaSegni(); faiBarra(); segui();
    addEventListener('click', tocco, true); addEventListener('keydown', tasto); if (!lettura) ricorda(true);
  }
  function aggiorna() { return carica().then(function () { if (attiva && !lettura && foglio.hidden) { disegnaSegni(); faiBarra(); } }); }
  function entra() { accendi(); return aggiorna(); }                                // si puo' scrivere subito, le note salvate arrivano appena il server risponde
  setInterval(function () { if (attiva && !lettura && sospese()) aggiorna(); }, 20000);
  function spegni() {
    attiva = false; cancelAnimationFrame(giro); chiudi(); ospite.style.display = 'none'; document.documentElement.classList.remove('con-note'); removeEventListener('click', tocco, true); removeEventListener('keydown', tasto); ricorda(false);
    if (lettura) { lettura = false; history.replaceState(null, '', QUI); unisci(); }
  }

  note = ((leggiTutte()[QUI] || {}).note || []);
  var torna = [].slice.call(document.querySelectorAll('footer a[href="../"]')).pop();
  if (torna) { var tastino = crea('button', '', 'Lascia una nota', entra); tastino.style.cssText = 'all:unset;box-sizing:border-box;cursor:pointer;margin:-10px -10px -10px calc(1.4em - 10px);padding:10px;text-decoration:underline;text-underline-offset:inherit;text-decoration-thickness:inherit'; tastino.addEventListener('focus', function () { if (tastino.matches(':focus-visible')) tastino.style.outline = '3px solid currentColor'; }); tastino.addEventListener('blur', function () { tastino.style.outline = ''; }); torna.after(tastino); }
  function daLink() {
    var m = /^#note=([zp][\w-]+)$/.exec(location.hash); if (!m) {
      var u = /^#nota=([0-9a-f-]{36})$/.exec(location.hash); if (!u && location.hash !== '#note') return false;
      entra().then(function () { var n = u && note.filter(function (v) { return v.id === u[1]; })[0]; history.replaceState(null, '', QUI); setTimeout(function () { if (n) { vai(n); scrivi(n, false); } else if (archivio || conta()) rivedi(); }, u ? 700 : 0); }); return true;
    }
    spacchetta(m[1]).then(function (v) { if (attiva) spegni(); lettura = true; note = v; accendi(); setTimeout(function () { leggi(0); }, 700); }).catch(function () { /* link incompleto: si vede la pagina normale */ });
    return true;
  }
  addEventListener('hashchange', daLink); if (!daLink()) { if (ricordato()) entra(); else if (Object.keys(leggiTutte()).length) carica(); }
})();
