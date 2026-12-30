/* Serve il sito e conserva le note. Nessuna libreria esterna: basta Node.
   Le note stanno in un solo file leggibile, /dati/note.json. Una nota eliminata resta nel file, segnata come tale. */
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { randomUUID } = require('node:crypto');
const SITO = path.resolve(process.env.SITO || '/sito'), DATI = path.resolve(process.env.DATI || '/dati'), PORTA = +process.env.PORTA || 8080;
const ORIGINI = (process.env.ORIGINI || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
const FILE = path.join(DATI, 'note.json'), MAX_NOTE = 2000, MAX_CORPO = 16 * 1024, MAX_AL_MINUTO = 120;
const TIPI = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

/* --- archivio --- */
fs.mkdirSync(DATI, { recursive: true });
let note = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : [], coda = Promise.resolve();
function scrivi(nuove) {                                   // prima su un file a parte, poi al posto del vecchio: un'interruzione non lo rovina
  return coda = coda.catch(() => {}).then(async () => {
    const v = nuove(note), tmp = FILE + '.tmp', f = await fs.promises.open(tmp, 'w');
    try { await f.writeFile(JSON.stringify(v, null, 1)); await f.sync(); } finally { await f.close(); }
    await fs.promises.rename(tmp, FILE); note = v;
  });
}
class Errore extends Error { constructor(stato, testo) { super(testo); this.stato = stato; } }
const testo = (v, max, nome) => { if (typeof v !== 'string' || !v.trim() || v.length > max) throw new Error(nome); return v.trim(); };
const numero = (v, nome) => { if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 1e4) throw new Error(nome); return v; };
function controlla(c) {
  try {
    if (!/^[a-z0-9-]{1,60}$/.test(c.pagina)) throw new Error('pagina');
    if (typeof c.e !== 'string' || !/^[\d.]{0,160}$/.test(c.e)) throw new Error('e');
    return { pagina: c.pagina, nome: testo(c.nome, 60, 'nome'), e: c.e, x: numero(c.x, 'x'), y: numero(c.y, 'y'), q: c.q === null ? null : numero(c.q, 'q'), su: testo(c.su, 140, 'su'), t: testo(c.t, 4000, 't'), ...(typeof c.k === 'string' && /^[0-9a-f]{32}$/.test(c.k) ? { k: c.k } : {}) };
  } catch (e) { throw new Errore(400, 'Campo non valido: ' + e.message); }
}
let finestra = 0, scritture = 0;
function frena() { const m = Math.floor(Date.now() / 60000); if (m !== finestra) { finestra = m; scritture = 0; } if (++scritture > MAX_AL_MINUTO) throw new Errore(429, 'Troppe richieste, riprova tra un minuto'); }
async function corpo(req) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Errore(415, 'Serve JSON');
  const pezzi = []; let n = 0; for await (const p of req) { if ((n += p.length) > MAX_CORPO) throw new Errore(413, 'Nota troppo lunga'); pezzi.push(p); }
  let v; try { v = JSON.parse(Buffer.concat(pezzi).toString('utf8')); } catch { throw new Errore(400, 'JSON non valido'); }
  if (!v || typeof v !== 'object') throw new Errore(400, 'JSON non valido'); return v;
}
async function api(req, res, via) {
  const manda = (stato, v) => { res.writeHead(stato, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
  const vive = () => note.filter(n => !n.eliminata), id = (/^\/([0-9a-f-]{36})$/.exec(via) || [])[1];
  if (via === '' && req.method === 'GET') return manda(200, { note: vive() });
  if (via === '' && req.method === 'POST') {
    frena(); const n = { id: randomUUID(), ...controlla(await corpo(req)), scritta: new Date().toISOString() };
    if (note.length >= MAX_NOTE) throw new Errore(507, 'Archivio pieno');
    const gia = v => n.k && v.find(o => o.k === n.k); await scrivi(v => gia(v) ? v : [...v, n]); return manda(201, gia(note) || n);   // spedita due volte: resta una
  }
  if (id && (req.method === 'PUT' || req.method === 'DELETE')) {
    frena(); let cambio;
    if (req.method === 'PUT') { const c = await corpo(req); try { cambio = { t: testo(c.t, 4000, 't'), modificata: new Date().toISOString() }; } catch { throw new Errore(400, 'Campo non valido: t'); } } else cambio = { eliminata: new Date().toISOString() };
    if (!vive().some(n => n.id === id)) throw new Errore(404, 'Nota non trovata');
    await scrivi(v => v.map(n => n.id === id ? { ...n, ...cambio } : n)); return manda(200, note.find(n => n.id === id));
  }
  throw new Errore(via === '' || id ? 405 : 404, 'Richiesta non prevista');
}

/* --- pagine --- */
async function pagina(req, res, via) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new Errore(405, 'Richiesta non prevista');
  let f = path.join(SITO, via); if (f !== SITO && !f.startsWith(SITO + path.sep) || /(^|\/)\./.test(via)) throw new Errore(404, 'Pagina non trovata');
  let s = await fs.promises.stat(f).catch(() => null);
  if (s && s.isDirectory()) { if (!via.endsWith('/')) { res.writeHead(301, { Location: './' + path.posix.basename(via) + '/' }); return res.end(); } f = path.join(f, 'index.html'); s = await fs.promises.stat(f).catch(() => null); }
  if (!s || !s.isFile()) throw new Errore(404, 'Pagina non trovata');
  const est = path.extname(f), tag = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`, testa = { 'Content-Type': TIPI[est] || 'application/octet-stream', ETag: tag, 'Cache-Control': est === '.woff2' ? 'public, max-age=604800' : 'no-cache', 'X-Robots-Tag': 'noindex' };
  if (req.headers['if-none-match'] === tag) { res.writeHead(304, testa); return res.end(); }
  res.writeHead(200, { ...testa, 'Content-Length': s.size }); if (req.method === 'HEAD') return res.end();
  fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin');
  try {
    let via; try { via = decodeURIComponent(req.url.split('?')[0]); } catch { throw new Errore(400, 'Indirizzo non valido'); } if (via.includes('\0')) throw new Errore(400, 'Indirizzo non valido');
    if (via === '/api/note' || via.startsWith('/api/note/')) {
      const da = req.headers.origin; res.setHeader('Vary', 'Origin');
      if (da && ORIGINI.includes(da)) { res.setHeader('Access-Control-Allow-Origin', da); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); }
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
      return await api(req, res, via.slice('/api/note'.length));
    }
    await pagina(req, res, via);
  } catch (e) {
    if (!e.stato) console.error(new Date().toISOString(), req.method, req.url, e);
    if (res.headersSent) return res.destroy();
    res.writeHead(e.stato || 500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close' }); res.end(JSON.stringify({ errore: e.stato ? e.message : 'Errore del server' }));
  }
});
server.requestTimeout = 15000;
server.listen(PORTA, () => console.log(`Sito e note sulla porta ${PORTA}, ${note.length} note in ${FILE}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => coda.catch(() => {}).then(() => process.exit(0))); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); });
